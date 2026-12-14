const fs = require('fs');
const path = require('path');
const readline = require('readline');
const crypto = require('crypto');
const { execSync, spawnSync } = require('child_process');

const ROOT_DIR = process.cwd();
const PROFILE_PATH = path.join(ROOT_DIR, '.korex-azure.local.json');
const DEFAULT_AES_SECRET = 'Korex_Contabilidad_Master_Security_Key_2026_Enterprise_AES';

function createRl() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

function ask(rl, promptText, defaultVal = '') {
  return new Promise((resolve) => {
    const suffix = defaultVal ? ` [${defaultVal}]` : '';
    rl.question(`${promptText}${suffix}: `, (answer) => {
      const trimmed = (answer || '').trim();
      resolve(trimmed || defaultVal);
    });
  });
}

function encryptAes(plainText) {
  if (!plainText || plainText.startsWith('ENC(')) return plainText;
  const secret = process.env.ENCRYPTION_KEY || DEFAULT_AES_SECRET;
  const key = crypto.createHash('sha256').update(secret).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `ENC(${iv.toString('hex')}:${encrypted})`;
}

function tryExec(cmd) {
  try {
    return execSync(cmd, { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

function detectProjectDefaults() {
  let projectName = path.basename(ROOT_DIR);
  let appPort = '3003';
  const pkgPath = path.join(ROOT_DIR, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.name) projectName = pkg.name;
      const devScript = pkg.scripts?.dev || '';
      const portMatch = devScript.match(/-p\s+(\d+)/);
      if (portMatch) appPort = portMatch[1];
    } catch {}
  }

  const gitBranch = tryExec('git branch --show-current') || 'main';
  let gitRepoUrl = tryExec('git remote get-url origin') || '';
  if (gitRepoUrl.startsWith('git@github.com:')) {
    gitRepoUrl = 'https://github.com/' + gitRepoUrl.slice('git@github.com:'.length);
  }

  let sqlInitScript = '';
  const bdDir = path.join(ROOT_DIR, 'BaseDatos');
  if (fs.existsSync(bdDir)) {
    const sqlFiles = fs.readdirSync(bdDir).filter((f) => f.toLowerCase().endsWith('_pg_blanco.sql') || f.toLowerCase().endsWith('.sql'));
    if (sqlFiles.length > 0) sqlInitScript = path.join('BaseDatos', sqlFiles[0]).replace(/\\/g, '/');
  }

  const cleanSlug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return {
    projectName,
    gitRepoUrl,
    gitBranch,
    vmHost: '20.106.153.180',
    vmUser: 'azureuser',
    pemPath: 'F:\\Proyectos\\vm-korex-controlcenter_key.pem',
    vmProjectsDir: '/home/azureuser/proyectos',
    vmFolderName: path.basename(ROOT_DIR),
    pgHost: 'psql-korex-controlcenter.postgres.database.azure.com',
    pgPort: '5432',
    pgAdminUser: 'korexadmin',
    pgDevDb: `${cleanSlug}_dev`,
    pgDevUser: `${cleanSlug}_user`,
    sqlInitScript,
    appPort,
  };
}

function loadProfile() {
  const defaults = detectProjectDefaults();
  if (!fs.existsSync(PROFILE_PATH)) return defaults;
  try {
    return { ...defaults, ...JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8')) };
  } catch {
    return defaults;
  }
}

function saveProfile(profile) {
  fs.writeFileSync(PROFILE_PATH, JSON.stringify(profile, null, 2), 'utf8');
  console.log(`\n✅ Perfil guardado localmente en ${path.basename(PROFILE_PATH)} (ignorado por Git).`);
}

function findPsqlExe() {
  const base = 'C:\\Program Files\\PostgreSQL';
  if (!fs.existsSync(base)) return 'psql';
  const versions = fs.readdirSync(base).sort().reverse();
  for (const v of versions) {
    const candidate = path.join(base, v, 'bin', 'psql.exe');
    if (fs.existsSync(candidate)) return candidate;
  }
  return 'psql';
}

function fixPemPermissions(pemPath) {
  if (!pemPath || !fs.existsSync(pemPath)) return;
  try {
    execSync(`icacls "${pemPath}" /inheritance:r`, { stdio: 'ignore' });
    execSync(`icacls "${pemPath}" /grant:r "${process.env.USERNAME}:(R)"`, { stdio: 'ignore' });
  } catch {}
}

function getPgClientClass() {
  try {
    return require(path.join(ROOT_DIR, 'node_modules', 'pg')).Client;
  } catch {
    try {
      return require('pg').Client;
    } catch {
      return null;
    }
  }
}

async function configureProfile(rl, profile) {
  console.log('\n--- Configurar Perfil del Proyecto (sin guardar contraseñas) ---');
  profile.projectName = await ask(rl, 'Nombre del proyecto', profile.projectName);
  profile.gitRepoUrl = await ask(rl, 'URL Git HTTPS del repositorio', profile.gitRepoUrl);
  profile.gitBranch = await ask(rl, 'Rama Git de desarrollo', profile.gitBranch);
  profile.vmHost = await ask(rl, 'IP o Host de la VM Azure', profile.vmHost);
  profile.vmUser = await ask(rl, 'Usuario SSH de la VM', profile.vmUser);
  profile.pemPath = await ask(rl, 'Ruta local del archivo .pem', profile.pemPath);
  profile.vmProjectsDir = await ask(rl, 'Carpeta base en la VM', profile.vmProjectsDir);
  profile.vmFolderName = await ask(rl, 'Nombre carpeta del repo en VM', profile.vmFolderName);
  profile.pgHost = await ask(rl, 'Host Azure PostgreSQL', profile.pgHost);
  profile.pgPort = await ask(rl, 'Puerto PostgreSQL', profile.pgPort);
  profile.pgAdminUser = await ask(rl, 'Usuario Admin PostgreSQL', profile.pgAdminUser);
  profile.pgDevDb = await ask(rl, 'Base de datos DEV destino', profile.pgDevDb);
  profile.pgDevUser = await ask(rl, 'Usuario DEV aislado', profile.pgDevUser);
  profile.sqlInitScript = await ask(rl, 'Script SQL inicial (relativo al repo)', profile.sqlInitScript);
  profile.appPort = await ask(rl, 'Puerto local Next.js/Web', profile.appPort);
  saveProfile(profile);
  return profile;
}

async function testAzurePg(rl, profile) {
  const Client = getPgClientClass();
  if (!Client) {
    console.log('\n❌ No se encontró el paquete "pg". Ejecuta primero "npm install".');
    return;
  }
  const user = await ask(rl, 'Usuario PostgreSQL a probar', profile.pgDevUser);
  const db = await ask(rl, 'Base de datos a probar', profile.pgDevDb);
  const pass = await ask(rl, `Contraseña para ${user}`);
  const client = new Client({
    host: profile.pgHost,
    port: Number(profile.pgPort),
    database: db,
    user,
    password: pass,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  });

  try {
    await client.connect();
    const res = await client.query('SELECT current_database() AS db, current_user AS usr, version() AS ver');
    console.log('\n✅ Conexión SSL/TLS exitosa:');
    console.log(`   BD: ${res.rows[0].db} | Usuario: ${res.rows[0].usr}`);
  } catch (err) {
    console.log(`\n❌ Error conectando a Azure PostgreSQL: ${err.message}`);
  } finally {
    await client.end().catch(() => {});
  }
}

async function createAzureDbAndUser(rl, profile) {
  const Client = getPgClientClass();
  if (!Client) {
    console.log('\n❌ No se encontró el paquete "pg". Ejecuta primero "npm install".');
    return;
  }
  console.log(`\n--- Crear BD "${profile.pgDevDb}" y Rol "${profile.pgDevUser}" en ${profile.pgHost} ---`);
  const adminPass = await ask(rl, `Contraseña de Admin (${profile.pgAdminUser})`);
  const devPass = await ask(rl, `Nueva contraseña para el usuario (${profile.pgDevUser})`);
  if (!adminPass || !devPass) {
    console.log('❌ Ambas contraseñas son requeridas.');
    return;
  }

  const adminClient = new Client({
    host: profile.pgHost,
    port: Number(profile.pgPort),
    database: 'postgres',
    user: profile.pgAdminUser,
    password: adminPass,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });

  try {
    await adminClient.connect();
    const safePass = devPass.replace(/'/g, "''");
    await adminClient.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${profile.pgDevUser}') THEN CREATE ROLE "${profile.pgDevUser}" WITH LOGIN PASSWORD '${safePass}'; END IF; END $$;`);
    await adminClient.query(`GRANT "${profile.pgDevUser}" TO "${profile.pgAdminUser}";`);

    const dbCheck = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [profile.pgDevDb]);
    if (dbCheck.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${profile.pgDevDb}" OWNER "${profile.pgDevUser}" ENCODING 'UTF8';`);
      console.log(`✅ Base de datos "${profile.pgDevDb}" creada.`);
    } else {
      console.log(`ℹ️ La base de datos "${profile.pgDevDb}" ya existía.`);
    }

    await adminClient.query(`REVOKE ALL ON DATABASE "${profile.pgDevDb}" FROM PUBLIC;`);
    await adminClient.query(`GRANT ALL PRIVILEGES ON DATABASE "${profile.pgDevDb}" TO "${profile.pgDevUser}";`);
  } catch (err) {
    console.log(`❌ Error en creación de rol/BD: ${err.message}`);
    await adminClient.end().catch(() => {});
    return;
  }
  await adminClient.end().catch(() => {});

  const dbClient = new Client({
    host: profile.pgHost,
    port: Number(profile.pgPort),
    database: profile.pgDevDb,
    user: profile.pgAdminUser,
    password: adminPass,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  try {
    await dbClient.connect();
    await dbClient.query(`GRANT ALL ON SCHEMA public TO "${profile.pgDevUser}";`);
    console.log(`✅ Permisos sobre esquema public otorgados a "${profile.pgDevUser}".`);
  } catch (err) {
    console.log(`❌ Error otorgando permisos en esquema public: ${err.message}`);
  } finally {
    await dbClient.end().catch(() => {});
  }
}

async function loadSqlScript(rl, profile) {
  const scriptRel = await ask(rl, 'Archivo SQL a cargar', profile.sqlInitScript);
  const fullSql = path.join(ROOT_DIR, scriptRel);
  if (!scriptRel || !fs.existsSync(fullSql)) {
    console.log(`\n❌ No se encontró el archivo: ${fullSql}`);
    return;
  }
  const pass = await ask(rl, `Contraseña de (${profile.pgDevUser})`);
  const psqlExe = findPsqlExe();
  const connStr = `host=${profile.pgHost} port=${profile.pgPort} dbname=${profile.pgDevDb} user=${profile.pgDevUser} sslmode=require`;
  console.log(`\nEjecutando ${path.basename(fullSql)} con UTF8 usando ${psqlExe}...`);
  const res = spawnSync(psqlExe, [connStr, '-v', 'ON_ERROR_STOP=1', '-f', fullSql], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: { ...process.env, PGCLIENTENCODING: 'UTF8', PGPASSWORD: pass },
  });
  if (res.status === 0) {
    console.log('\n✅ Script SQL cargado exitosamente.');
  } else {
    console.log(`\n❌ La carga finalizó con código ${res.status}.`);
  }
}

async function switchEnvMode(rl, profile) {
  const envPath = path.join(ROOT_DIR, '.env');
  const bakPath = path.join(ROOT_DIR, '.env.bak.local');
  const mode = await ask(rl, '1 = Apuntar .env a Azure DEV | 2 = Restaurar .env.bak.local', '1');

  if (mode === '2') {
    if (!fs.existsSync(bakPath)) {
      console.log('❌ No existe .env.bak.local para restaurar.');
      return;
    }
    fs.copyFileSync(bakPath, envPath);
    console.log('✅ .env restaurado desde .env.bak.local.');
    return;
  }

  const pass = await ask(rl, `Contraseña de (${profile.pgDevUser}) para cifrar en .env`);
  if (!pass) return;
  if (fs.existsSync(envPath) && !fs.existsSync(bakPath)) {
    fs.copyFileSync(envPath, bakPath);
    console.log('ℹ️ Respaldo creado en .env.bak.local.');
  }

  const encPass = encryptAes(pass);
  const url = `postgresql://${profile.pgDevUser}:${encPass}@${profile.pgHost}:${profile.pgPort}/${profile.pgDevDb}?sslmode=require&schema=public`;
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const upsert = (src, key, val) => {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(src)) return src.replace(regex, `${key}="${val}"`);
    return src + (src.endsWith('\n') || src === '' ? '' : '\n') + `${key}="${val}"\n`;
  };
  content = upsert(content, 'DATABASE_PROVIDER', 'postgresql');
  content = upsert(content, 'DATABASE_URL_POSTGRES', url);
  content = upsert(content, 'DATABASE_URL', url);
  fs.writeFileSync(envPath, content, 'utf8');
  console.log(`✅ .env actualizado apuntando a ${profile.pgDevDb} en Azure (con sslmode=require y contraseña ENC).`);
}

function connectVmSsh(profile) {
  fixPemPermissions(profile.pemPath);
  const args = [];
  if (profile.pemPath && fs.existsSync(profile.pemPath)) {
    args.push('-i', profile.pemPath);
  }
  args.push(`${profile.vmUser}@${profile.vmHost}`);
  console.log(`\nConectando por SSH a ${profile.vmUser}@${profile.vmHost}...`);
  spawnSync('ssh', args, { stdio: 'inherit' });
}

function syncProjectOnVm(profile) {
  fixPemPermissions(profile.pemPath);
  const remoteRepo = `${profile.vmProjectsDir}/${profile.vmFolderName}`;
  const remoteCmd = [
    `mkdir -p "${profile.vmProjectsDir}"`,
    `if [ -d "${remoteRepo}/.git" ]; then cd "${remoteRepo}" && git fetch origin && git checkout "${profile.gitBranch}" && git pull origin "${profile.gitBranch}"; else cd "${profile.vmProjectsDir}" && git clone -b "${profile.gitBranch}" "${profile.gitRepoUrl}" "${profile.vmFolderName}" && cd "${remoteRepo}"; fi`,
    `npm install`,
    `if [ -f prisma/schema.prisma ]; then npx prisma generate; fi`,
    `if node -e "const p=require('./package.json'); process.exit(p.scripts&&p.scripts.typecheck?0:1)"; then npm run typecheck; fi`,
    `pwd`,
  ].join(' && ');

  const args = [];
  if (profile.pemPath && fs.existsSync(profile.pemPath)) {
    args.push('-i', profile.pemPath);
  }
  args.push(`${profile.vmUser}@${profile.vmHost}`, remoteCmd);
  console.log(`\nSincronizando "${profile.projectName}" en VM (${remoteRepo})...`);
  const res = spawnSync('ssh', args, { stdio: 'inherit' });
  if (res.status === 0) {
    console.log(`\n✅ Proyecto sincronizado y validado en la VM: ${remoteRepo}`);
  } else {
    console.log(`\n❌ Error sincronizando en VM (código ${res.status}).`);
  }
}

function startLocalDev(profile) {
  console.log(`\nIniciando servidor local en puerto ${profile.appPort}... (Ctrl+C para detener)`);
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  spawnSync(npmCmd, ['run', 'dev'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: { ...process.env, PORT: profile.appPort },
  });
}

async function main() {
  const rl = createRl();
  let profile = loadProfile();

  while (true) {
    console.log('\n================================================================');
    console.log(`  KOREX AZURE & VM ASSISTANT | Proyecto: ${profile.projectName}`);
    console.log('================================================================');
    console.log(`  VM     : ${profile.vmUser}@${profile.vmHost} -> ${profile.vmProjectsDir}/${profile.vmFolderName} (${profile.gitBranch})`);
    console.log(`  Azure  : ${profile.pgHost} -> BD: ${profile.pgDevDb} (${profile.pgDevUser})`);
    console.log('----------------------------------------------------------------');
    console.log('  1. Configurar perfil del proyecto (sin contraseñas)');
    console.log('  2. Probar conexión a Azure PostgreSQL (SSL)');
    console.log('  3. Crear BD y usuario aislado en Azure PostgreSQL');
    console.log('  4. Cargar script SQL inicial en Azure (UTF8)');
    console.log('  5. Alternar .env local (Azure DEV <-> Respaldo local)');
    console.log('  6. Abrir consola SSH en la VM');
    console.log('  7. Clonar / Actualizar y validar proyecto en la VM');
    console.log('  8. Iniciar servidor local (npm run dev)');
    console.log('  0. Salir');

    const opt = await ask(rl, '\nElige una opción [0-8]', '0');
    if (opt === '0') break;
    if (opt === '1') profile = await configureProfile(rl, profile);
    else if (opt === '2') await testAzurePg(rl, profile);
    else if (opt === '3') await createAzureDbAndUser(rl, profile);
    else if (opt === '4') await loadSqlScript(rl, profile);
    else if (opt === '5') await switchEnvMode(rl, profile);
    else if (opt === '6') connectVmSsh(profile);
    else if (opt === '7') syncProjectOnVm(profile);
    else if (opt === '8') startLocalDev(profile);
    else console.log('Opción no válida.');
  }

  rl.close();
}

main();
