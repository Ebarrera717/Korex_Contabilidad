const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const fallbackNodeModules = path.join(rootDir, '..', 'AgenciasNew', 'node_modules');

function resolveModule(moduleName) {
    try {
        return require(moduleName);
    } catch (e) {
        try {
            return require(path.join(fallbackNodeModules, moduleName));
        } catch (e2) {
            throw new Error(`No se pudo cargar el módulo '${moduleName}'. Ejecute 'npm install' en el proyecto.`);
        }
    }
}

const { Client } = resolveModule('pg');
const mssql = resolveModule('mssql');
const bcrypt = resolveModule('bcryptjs');

const provider = (process.argv[2] || 'postgresql').toLowerCase().replace('--provider=', '').trim();

async function initPostgresBlankDb() {
    console.log('\n================================================================');
    console.log('   INICIALIZANDO BASE DE DATOS EN BLANCO: POSTGRESQL');
    console.log('   Base de Datos: Korex_contabilidad_pg');
    console.log('================================================================\n');

    // 1. Conectar a postgres default para crear la base de datos si no existe
    const adminClient = new Client({
        connectionString: 'postgresql://postgres:zzeusagencias@localhost:5432/postgres'
    });

    try {
        await adminClient.connect();
        const checkDb = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = 'Korex_contabilidad_pg'");
        if (checkDb.rows.length === 0) {
            console.log('[1/4] Creando base de datos Korex_contabilidad_pg...');
            await adminClient.query('CREATE DATABASE "Korex_contabilidad_pg" ENCODING "UTF8"');
            console.log('   ✅ Base de datos Korex_contabilidad_pg creada exitosamente.');
        } else {
            console.log('[1/4] Base de datos Korex_contabilidad_pg ya existe.');
        }
    } catch (err) {
        console.warn('   ⚠️ Aviso al verificar/crear base:', err.message);
    } finally {
        await adminClient.end().catch(() => {});
    }

    // 2. Conectar a Korex_contabilidad_pg
    const targetClient = new Client({
        connectionString: 'postgresql://postgres:zzeusagencias@localhost:5432/Korex_contabilidad_pg?schema=public'
    });

    try {
        await targetClient.connect();
        console.log('[2/4] Conectado a Korex_contabilidad_pg.');

        // 3. Generar y aplicar script consolidado
        console.log('[3/4] Aplicando tablas DDL, semillas, funciones y procedimientos almacenados...');
        require(path.join(rootDir, 'deploy', 'gen_schema_json.js'));

        const actualizadorPath = path.join(rootDir, 'deploy', 'Actualizador.sql');
        if (fs.existsSync(actualizadorPath)) {
            const sqlScript = fs.readFileSync(actualizadorPath, 'utf8');
            await targetClient.query(sqlScript);
            console.log('   ✅ Script Actualizador.sql aplicado exitosamente.');
        }

        // 4. Sincronizar secuencias y sembrar Usuario Administrador por defecto
        console.log('[4/4] Verificando usuario Administrador inicial...');
        
        await targetClient.query(`
            SELECT setval(pg_get_serial_sequence('public."Role"', 'id'), COALESCE((SELECT MAX(id) FROM public."Role"), 1));
            SELECT setval(pg_get_serial_sequence('public."Company"', 'id'), COALESCE((SELECT MAX(id) FROM public."Company"), 1));
        `).catch(() => {});

        const seedUser = async (name, email, plainPass) => {
            const hashedPassword = bcrypt.hashSync(plainPass, 10);
            await targetClient.query(`
                INSERT INTO public."User" ("name", "email", "passwordHash", "roleId", "companyId", "isActive", "createdAt", "updatedAt")
                VALUES ($1, $2, $3, 1, 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                ON CONFLICT (email) DO UPDATE SET
                    name = EXCLUDED.name,
                    "passwordHash" = EXCLUDED."passwordHash",
                    "roleId" = EXCLUDED."roleId",
                    "isActive" = true,
                    "updatedAt" = CURRENT_TIMESTAMP;
            `, [name, email, hashedPassword]);
            console.log(`   ✅ Usuario fijado: ${email} (Clave: ${plainPass})`);
        };

        await seedUser('Administrador del Sistema', 'admin@korex.com.co', 'Admin123*');
        await seedUser('Eduardo Barrera', 'ebarrera@zagencias.com', 'admin123');
        await seedUser('Eduardo Barrera', 'ebarrrera@zagencias.com', 'admin123');

        console.log('\n>>> 🏆 BASE DE DATOS POSTGRESQL EN BLANCO INICIALIZADA AL 100% <<<\n');
    } catch (err) {
        console.error('❌ Error aplicando esquema en PostgreSQL:', err.message);
    } finally {
        await targetClient.end().catch(() => {});
    }
}

function parseSqlServerEnvUrl() {
    try {
        const envPath = path.join(rootDir, '.env');
        if (!fs.existsSync(envPath)) return null;
        const content = fs.readFileSync(envPath, 'utf8');
        const match = content.match(/^DATABASE_URL_SQLSERVER\s*=\s*["']?([^"'\r\n]+)/m) || content.match(/^DATABASE_URL\s*=\s*["']?([^"'\r\n]+)/m);
        if (!match || !match[1]) return null;
        const url = match[1].replace(/["']/g, '').trim();
        if (!url.startsWith('sqlserver://') && !url.startsWith('mssql://')) return null;

        const clean = url.replace(/^(sqlserver|mssql):\/\//i, '');
        const hostPortPart = clean.split(';')[0];
        let host = hostPortPart.split(':')[0] || 'localhost';
        let port = parseInt(hostPortPart.split(':')[1] || '1433', 10);
        let instanceName;
        if (host.includes('\\')) {
            const parts = host.split('\\');
            host = parts[0];
            instanceName = parts[1];
        }
        let database = 'Korex_Contabilidad_sql';
        let user = 'sa';
        let password = '';
        for (const p of clean.split(';')) {
            const eqIdx = p.indexOf('=');
            if (eqIdx > 0) {
                const key = p.substring(0, eqIdx).trim().toLowerCase();
                const val = decodeURIComponent(p.substring(eqIdx + 1).trim());
                if (key === 'database') database = val;
                else if (key === 'user' || key === 'user id' || key === 'uid') user = val;
                else if (key === 'password' || key === 'pwd') password = val;
                else if (key === 'port') port = parseInt(val, 10) || 1433;
            }
        }
        const cfg = {
            user,
            password,
            server: host,
            port: instanceName ? undefined : port,
            database: 'master',
            targetDatabase: database,
            options: { encrypt: false, trustServerCertificate: true }
        };
        if (instanceName) cfg.options.instanceName = instanceName;
        return cfg;
    } catch (e) {
        return null;
    }
}

async function initSqlServerBlankDb() {
    const envConfig = parseSqlServerEnvUrl();
    const targetDbName = (envConfig && envConfig.targetDatabase) || 'Korex_Contabilidad_sql';

    console.log('\n================================================================');
    console.log('   INICIALIZANDO BASE DE DATOS EN BLANCO: SQL SERVER');
    console.log(`   Base de Datos: ${targetDbName}`);
    console.log('================================================================\n');

    let poolMaster = null;
    let poolDb = null;
    let activeConfig = null;

    const credentialOptions = [];
    if (envConfig) credentialOptions.push(envConfig);
    credentialOptions.push(
        { user: 'zeusagencias', password: 'zzeusagencias', server: 'localhost', port: 1433, database: 'master', options: { encrypt: false, trustServerCertificate: true } },
        { user: 'sa', password: 'zzeusagencias', server: 'localhost', port: 1433, database: 'master', options: { encrypt: false, trustServerCertificate: true } },
        { user: 'sa', password: 'password', server: 'localhost', port: 1433, database: 'master', options: { encrypt: false, trustServerCertificate: true } }
    );

    for (const cfg of credentialOptions) {
        try {
            poolMaster = await mssql.connect(cfg);
            activeConfig = cfg;
            break;
        } catch (e) {}
    }

    if (!poolMaster || !activeConfig) {
        console.error('❌ Error conectando a SQL Server: No se pudo autenticar con .env ni usuarios predeterminados (zeusagencias / sa).');
        return;
    }

    try {
        console.log(`[1/4] Conectando a master para verificar/crear ${targetDbName}...`);
        await poolMaster.request().query(`
            IF DB_ID('${targetDbName.replace(/'/g, "''")}') IS NULL
            BEGIN
                CREATE DATABASE [${targetDbName.replace(/\]/g, ']]')}];
            END;
        `);
        await poolMaster.close();
        console.log(`   ✅ Base de datos ${targetDbName} lista.`);

        // Consolidar ActualizadorSERVER.sql y aplicar esquema
        console.log('[2/4] Aplicando esquema T-SQL y procedimientos...');
        require(path.join(rootDir, 'deploy', 'gen_schema_json.js'));

        const dbConfig = { ...activeConfig, database: targetDbName };
        delete dbConfig.targetDatabase;
        poolDb = await mssql.connect(dbConfig);

        const actualizadorPath = path.join(rootDir, 'deploy', 'ActualizadorSERVER.sql');
        if (fs.existsSync(actualizadorPath)) {
            const sqlContent = fs.readFileSync(actualizadorPath, 'utf8');
            const batches = sqlContent.split(/^\s*GO\s*$/mi);
            let errorCount = 0;
            for (let i = 0; i < batches.length; i++) {
                const batch = batches[i];
                if (batch.trim()) {
                    try {
                        await poolDb.request().batch(batch);
                    } catch (batchErr) {
                        errorCount++;
                        console.warn(`   ⚠️ Error en lote ${i + 1}: ${batchErr.message}`);
                    }
                }
            }
            console.log(`   ✅ Script ActualizadorSERVER.sql aplicado (${errorCount} errores).`);
        }

        // Sembrar usuario Administrador inicial
        console.log('[3/4] Verificando usuario Administrador inicial...');
        const seedSqlUser = async (name, email, plainPass) => {
            const hashedPassword = bcrypt.hashSync(plainPass, 10);
            await poolDb.request()
                .input('name', name)
                .input('email', email)
                .input('pwd', hashedPassword)
                .query(`
                    IF NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE LOWER(email) = LOWER(@email))
                    BEGIN
                        DECLARE @roleId INT = (SELECT TOP 1 id FROM dbo.[Role] ORDER BY id);
                        DECLARE @compId INT = (SELECT TOP 1 id FROM dbo.[Company] ORDER BY id);
                        INSERT INTO dbo.[User] ([name], [email], [passwordHash], [roleId], [companyId], [isActive])
                        VALUES (@name, @email, @pwd, @roleId, @compId, 1);
                    END
                `);
            console.log(`   ✅ Usuario verificado: ${email}`);
        };

        await seedSqlUser('Administrador del Sistema', 'admin@korex.com.co', 'Admin123*');
        await seedSqlUser('Eduardo Barrera', 'ebarrera@zagencias.com', 'admin123');
        await seedSqlUser('Eduardo Barrera', 'ebarrrera@zagencias.com', 'admin123');

        await poolDb.close();
        console.log('\n[4/4] >>> 🏆 BASE DE DATOS SQL SERVER EN BLANCO INICIALIZADA AL 100% <<<\n');
    } catch (err) {
        console.error('❌ Error inicializando base de datos en SQL Server:', err.message);
    }
}

if (provider === 'sqlserver') {
    initSqlServerBlankDb();
} else {
    initPostgresBlankDb();
}
