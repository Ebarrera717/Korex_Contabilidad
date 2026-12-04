import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';
import mssql from 'mssql';

interface ParsedAccount {
    code: string;
    name: string;
    level: number;
    nature: 'DEBIT' | 'CREDIT';
    allowsMovement: boolean;
    requiresThirdParty: boolean;
    requiresCostCenter: boolean;
    isActive: boolean;
    parentCode?: string | null;
}

function inferNature(rawNature: string | null | undefined, code: string): 'DEBIT' | 'CREDIT' {
    const n = (rawNature || '').trim().toUpperCase();
    if (n === 'CR' || n === 'C' || n === 'CREDIT' || n === 'CREDITO' || n === 'CRÉDITO') return 'CREDIT';
    if (n === 'DB' || n === 'D' || n === 'DEBIT' || n === 'DEBITO' || n === 'DÉBITO') return 'DEBIT';
    const firstDigit = code.trim().charAt(0);
    // Clases PUC Colombia: 1 Activo, 5 Gastos, 6 Costos Venta, 7 Costos Producción, 8 Orden Deudoras = DEBIT
    if (['2', '3', '4', '9'].includes(firstDigit)) return 'CREDIT';
    return 'DEBIT';
}

function inferLevel(rawLevel: any, code: string): number {
    const lvl = Number(rawLevel);
    if (lvl >= 1 && lvl <= 6) return lvl;
    const len = code.trim().length;
    if (len <= 1) return 1;
    if (len === 2) return 2;
    if (len <= 4) return 3;
    if (len <= 6) return 4;
    return 5;
}

function inferParentCode(code: string, availableCodes: Set<string>, explicitParent?: string | null): string | null {
    if (explicitParent && explicitParent.trim() && explicitParent.trim() !== code && availableCodes.has(explicitParent.trim())) {
        return explicitParent.trim();
    }
    const clean = code.trim();
    for (let len = clean.length - 1; len >= 1; len--) {
        const prefix = clean.substring(0, len);
        if (availableCodes.has(prefix)) return prefix;
    }
    return null;
}

function parseCsvAccounts(csvText: string): ParsedAccount[] {
    const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
    if (lines.length === 0) return [];

    const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
    const firstCols = lines[0].split(sep).map((c) => c.trim().toLowerCase());
    const hasHeader = firstCols[0].includes('cod') || firstCols[0].includes('cuent') || firstCols[1]?.includes('nom');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const results: ParsedAccount[] = [];
    for (const line of dataLines) {
        const cols = line.split(sep).map((c) => c.replace(/^["']|["']$/g, '').trim());
        const code = cols[0];
        const name = cols[1];
        if (!code || !name) continue;

        const level = inferLevel(cols[2], code);
        const nature = inferNature(cols[3], code);
        const movStr = (cols[4] || '').toUpperCase();
        const allowsMovement = movStr ? ['1', 'S', 'SI', 'TRUE', 'D', 'DETALLE'].includes(movStr) : level >= 4;
        const reqThird = ['1', 'S', 'SI', 'TRUE'].includes((cols[5] || '').toUpperCase());
        const reqCc = ['1', 'S', 'SI', 'TRUE'].includes((cols[6] || '').toUpperCase());

        results.push({
            code,
            name,
            level,
            nature,
            allowsMovement,
            requiresThirdParty: reqThird,
            requiresCostCenter: reqCc,
            isActive: true
        });
    }
    return results;
}

async function fetchAccountsFromExternalSqlServer(params: {
    sourceType: 'ZEUS_SQLSERVER' | 'EXTERNAL_SQLSERVER';
    server: string;
    port?: number;
    database: string;
    user: string;
    password: string;
    customQuery?: string;
}): Promise<ParsedAccount[]> {
    const extPool = await new mssql.ConnectionPool({
        server: params.server,
        port: Number(params.port) || 1433,
        database: params.database,
        user: params.user,
        password: params.password,
        options: { encrypt: false, trustServerCertificate: true },
        connectionTimeout: 10000,
        requestTimeout: 30000
    }).connect();

    try {
        let query = '';
        if (params.sourceType === 'ZEUS_SQLSERVER') {
            query = `
                SELECT
                    RTRIM(LTRIM(CODICTA)) AS code,
                    RTRIM(LTRIM(DESCCTA)) AS name,
                    NIVELCTA AS level,
                    RTRIM(LTRIM(TIPOCTA)) AS tipoCta,
                    RTRIM(LTRIM(NATURALEZACTA)) AS nature,
                    INDCPICTA AS reqThird,
                    INDCCOCTA AS reqCc,
                    HABILITARCTA AS isActive,
                    RTRIM(LTRIM(CODDCTA)) AS parentCode
                FROM dbo.MAECONT
                WHERE CODICTA IS NOT NULL AND RTRIM(LTRIM(CODICTA)) <> ''
                ORDER BY NIVELCTA ASC, CODICTA ASC
            `;
        } else {
            const rawQ = (params.customQuery || '').trim();
            if (!rawQ.toUpperCase().startsWith('SELECT ')) {
                throw new Error('Por seguridad, la consulta externa debe iniciar con SELECT.');
            }
            if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|EXEC)\b/i.test(rawQ)) {
                throw new Error('Por seguridad, solo se permiten consultas de lectura (SELECT).');
            }
            query = rawQ;
        }

        const res = await extPool.request().query(query);
        const rows = res.recordset || [];

        return rows
            .filter((r: any) => r.code && String(r.code).trim() !== '')
            .map((r: any) => {
                const code = String(r.code).trim();
                const name = String(r.name || code).trim();
                const level = inferLevel(r.level, code);
                const tipo = String(r.tipoCta || '').trim().toUpperCase();
                const allowsMovement =
                    r.allowsMovement !== undefined
                        ? Boolean(r.allowsMovement)
                        : tipo === 'D' || tipo === 'DETALLE' || (tipo === '' && level >= 5);

                const reqThirdVal = r.reqThird ?? r.requiresThirdParty;
                const reqCcVal = r.reqCc ?? r.requiresCostCenter;

                return {
                    code,
                    name,
                    level,
                    nature: inferNature(r.nature, code),
                    allowsMovement,
                    requiresThirdParty: Number(reqThirdVal) > 0 || String(reqThirdVal).toUpperCase() === 'S' || reqThirdVal === true,
                    requiresCostCenter: Number(reqCcVal) > 0 || String(reqCcVal).toUpperCase() === 'S' || reqCcVal === true,
                    isActive: r.isActive === undefined ? true : Boolean(Number(r.isActive) !== 0 && r.isActive !== false),
                    parentCode: r.parentCode ? String(r.parentCode).trim() : null
                };
            });
    } finally {
        await extPool.close().catch(() => {});
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            action = 'PREVIEW',
            sourceType = 'ZEUS_SQLSERVER',
            replaceExisting = true,
            connection = {},
            csvContent = ''
        } = body;

        let parsedAccounts: ParsedAccount[] = [];

        if (sourceType === 'ZEUS_SQLSERVER' || sourceType === 'EXTERNAL_SQLSERVER') {
            const server = connection.server || 'ZEUSAGENCIAS10';
            const port = Number(connection.port) || 1433;
            const database = connection.database || 'ZeusContabilidad_Db';
            const user = connection.user || 'zeusagencias';
            const password = connection.password || 'zzeusagencias';

            parsedAccounts = await fetchAccountsFromExternalSqlServer({
                sourceType,
                server,
                port,
                database,
                user,
                password,
                customQuery: connection.customQuery
            });
        } else if (sourceType === 'CSV_EXCEL') {
            if (!csvContent || !String(csvContent).trim()) {
                return NextResponse.json({ success: false, message: 'Debe proporcionar el contenido CSV o archivo.' }, { status: 400 });
            }
            parsedAccounts = parseCsvAccounts(String(csvContent));
        } else {
            return NextResponse.json({ success: false, message: 'Origen de importación no soportado.' }, { status: 400 });
        }

        // Deduplicar por código manteniendo el último y ordenar por nivel + código
        const uniqueMap = new Map<string, ParsedAccount>();
        for (const acc of parsedAccounts) {
            uniqueMap.set(acc.code, acc);
        }
        const accounts = Array.from(uniqueMap.values()).sort((a, b) => a.level - b.level || a.code.localeCompare(b.code));

        if (accounts.length === 0) {
            return NextResponse.json({ success: false, message: 'No se encontraron cuentas válidas en el origen seleccionado.' }, { status: 400 });
        }

        if (action === 'PREVIEW') {
            const byLevel: Record<number, number> = {};
            for (const a of accounts) {
                byLevel[a.level] = (byLevel[a.level] || 0) + 1;
            }
            return NextResponse.json({
                success: true,
                total: accounts.length,
                byLevel,
                sample: accounts.slice(0, 15)
            });
        }

        // IMPORTACIÓN REAL EN EL MOTOR ACTIVO (Aislamiento estricto PG vs SQL Server)
        const availableCodes = new Set(accounts.map((a) => a.code));
        let insertedCount = 0;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                if (replaceExisting) {
                    const movCheck = await pool.request().query(`SELECT COUNT(*) AS cnt FROM dbo.[JournalEntryLine]`);
                    const movCount = movCheck.recordset[0]?.cnt || 0;
                    if (movCount > 0) {
                        return NextResponse.json(
                            {
                                success: false,
                                message: `Existen ${movCount} movimientos contables registrados. No se puede reemplazar el PUC completo; desmarque "Reemplazar cuentas semilla" para fusionar/actualizar.`
                            },
                            { status: 400 }
                        );
                    }
                    await pool.request().query(`
                        UPDATE dbo.[TaxConcept] SET [accountDebitId] = NULL, [accountCreditId] = NULL;
                        UPDATE dbo.[ThirdPartySubdivision] SET [accountId] = NULL;
                        DELETE FROM dbo.[Account];
                        DBCC CHECKIDENT ('dbo.Account', RESEED, 0);
                    `);
                }

                const codeToId = new Map<string, number>();
                if (!replaceExisting) {
                    const existingRes = await pool.request().query(`SELECT [id], [code] FROM dbo.[Account]`);
                    for (const r of existingRes.recordset || []) {
                        codeToId.set(String(r.code).trim(), r.id);
                    }
                }

                for (const acc of accounts) {
                    const parentCode = inferParentCode(acc.code, availableCodes, acc.parentCode);
                    const parentId = parentCode ? codeToId.get(parentCode) || null : null;

                    const reqSp = pool.request();
                    reqSp.input('p_id', codeToId.get(acc.code) || null);
                    reqSp.input('p_code', acc.code);
                    reqSp.input('p_name', acc.name);
                    reqSp.input('p_level', acc.level);
                    reqSp.input('p_nature', acc.nature);
                    reqSp.input('p_allows_movement', acc.allowsMovement ? 1 : 0);
                    reqSp.input('p_requires_third', acc.requiresThirdParty ? 1 : 0);
                    reqSp.input('p_requires_cc', acc.requiresCostCenter ? 1 : 0);
                    reqSp.input('p_parent_id', parentId);
                    reqSp.input('p_is_active', acc.isActive ? 1 : 0);
                    await reqSp.execute('dbo.spPucGuardar');

                    if (!codeToId.has(acc.code)) {
                        const idRes = await pool.request().input('code', acc.code).query(`SELECT [id] FROM dbo.[Account] WHERE [code] = @code`);
                        if (idRes.recordset[0]?.id) {
                            codeToId.set(acc.code, idRes.recordset[0].id);
                        }
                    }
                    insertedCount++;
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            if (replaceExisting) {
                const movRows = await executePostgresQuery(`SELECT COUNT(*)::int AS cnt FROM public."JournalEntryLine"`);
                const movCount = movRows[0]?.cnt || 0;
                if (movCount > 0) {
                    return NextResponse.json(
                        {
                            success: false,
                            message: `Existen ${movCount} movimientos contables registrados. Desmarque "Reemplazar cuentas semilla" para fusionar/actualizar.`
                        },
                        { status: 400 }
                    );
                }
                await executePostgresQuery(`
                    UPDATE public."TaxConcept" SET "accountDebitId" = NULL, "accountCreditId" = NULL;
                    UPDATE public."ThirdPartySubdivision" SET "accountId" = NULL;
                    DELETE FROM public."Account";
                `);
            }

            const codeToId = new Map<string, number>();
            if (!replaceExisting) {
                const existingRows = await executePostgresQuery(`SELECT id, code FROM public."Account"`);
                for (const r of existingRows) {
                    codeToId.set(String(r.code).trim(), r.id);
                }
            }

            for (const acc of accounts) {
                const parentCode = inferParentCode(acc.code, availableCodes, acc.parentCode);
                const parentId = parentCode ? codeToId.get(parentCode) || null : null;

                await executePostgresQuery(
                    'CALL public."spPucGuardar"($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
                    [
                        codeToId.get(acc.code) || null,
                        acc.code,
                        acc.name,
                        acc.level,
                        acc.nature,
                        acc.allowsMovement,
                        acc.requiresThirdParty,
                        acc.requiresCostCenter,
                        parentId,
                        acc.isActive
                    ]
                );

                if (!codeToId.has(acc.code)) {
                    const idRows = await executePostgresQuery(`SELECT id FROM public."Account" WHERE code = $1`, [acc.code]);
                    if (idRows[0]?.id) {
                        codeToId.set(acc.code, idRows[0].id);
                    }
                }
                insertedCount++;
            }
        }

        await recordTraceEvent({
            module: 'PUC',
            screen: 'Plan de Cuentas',
            action: 'IMPORT',
            eventType: 'INTEGRACION',
            stepName: `Importación PUC desde ${sourceType} (${insertedCount} cuentas)`,
            affectedId: sourceType,
            outputData: { total: insertedCount, replaceExisting }
        });

        return NextResponse.json({
            success: true,
            imported: insertedCount,
            message: `Se importaron ${insertedCount} cuentas al Plan Único de Cuentas.`
        });
    } catch (err: any) {
        console.error('[API_PUC_IMPORT_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
