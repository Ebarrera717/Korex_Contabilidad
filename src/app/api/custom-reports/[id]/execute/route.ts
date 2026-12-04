import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { REPORT_SOURCES } from '@/lib/report-designer-metadata';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json().catch(() => ({}));
        const runtimeFilterValues: Record<string, string> = body.runtimeFilterValues || {};

        let reportName = body.name || 'Reporte Personalizado';
        let baseTable: string = body.baseTable || '';
        let selectedColumns: any[] = body.selectedColumns || [];
        let filters: any[] = body.filters || [];

        // Cargar desde BD si id !== 'preview'
        if (id && id !== 'preview') {
            let row: any = null;
            if (isSQLServerMode()) {
                const pool = await getSQLServerConnection();
                try {
                    const res = await pool
                        .request()
                        .input('id', Number(id))
                        .query(`SELECT [name], [filtersJson] FROM dbo.[SavedReportQuery] WHERE [id] = @id AND [module] = 'REPORT_DESIGNER'`);
                    row = res.recordset[0];
                } finally {
                    await pool.close().catch(() => {});
                }
            } else {
                const rows = await executePostgresQuery(
                    `SELECT name, "filtersJson" FROM public."SavedReportQuery" WHERE id = $1 AND module = 'REPORT_DESIGNER'`,
                    [Number(id)]
                );
                row = rows[0];
            }

            if (!row) {
                return NextResponse.json({ success: false, message: 'Plantilla de reporte no encontrada.' }, { status: 404 });
            }

            reportName = row.name;
            const cfg = typeof row.filtersJson === 'string' ? JSON.parse(row.filtersJson) : row.filtersJson;
            baseTable = cfg.baseTable;
            selectedColumns = cfg.selectedColumns || [];
            filters = cfg.filters || [];
        }

        const source = REPORT_SOURCES[baseTable];
        if (!source) {
            return NextResponse.json({ success: false, message: `Fuente de datos no permitida: ${baseTable}` }, { status: 400 });
        }

        const colMap = new Map(source.columns.map((c) => [c.key, c]));
        const validCols = selectedColumns
            .map((sc: any) => {
                const meta = colMap.get(sc.key);
                if (!meta) return null;
                return {
                    key: meta.key,
                    label: sc.label || meta.label,
                    type: meta.type,
                    totalize: Boolean(sc.totalize),
                    pgExpr: meta.pgExpr,
                    sqlExpr: meta.sqlExpr
                };
            })
            .filter(Boolean) as Array<{
                key: string;
                label: string;
                type: 'text' | 'number' | 'date' | 'boolean';
                totalize: boolean;
                pgExpr: string;
                sqlExpr: string;
            }>;

        if (validCols.length === 0) {
            return NextResponse.json({ success: false, message: 'Debe seleccionar al menos una columna válida.' }, { status: 400 });
        }

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                const selectClause = validCols.map((c) => `${c.sqlExpr} AS [${c.key}]`).join(', ');
                const whereParts: string[] = ['1=1'];
                let pIdx = 0;

                for (const f of filters) {
                    const meta = colMap.get(f.columnKey);
                    if (!meta) continue;
                    const rawVal = runtimeFilterValues[f.id || f.columnKey] ?? f.defaultValue ?? '';
                    const val = String(rawVal).trim();
                    if (!val) continue;

                    const paramName = `p${pIdx++}`;
                    const op = (f.operator || 'CONTAINS').toUpperCase();

                    if (op === 'CONTAINS') {
                        request.input(paramName, `%${val}%`);
                        whereParts.push(`CAST(${meta.sqlExpr} AS NVARCHAR(MAX)) LIKE @${paramName}`);
                    } else if (op === 'EQUALS') {
                        request.input(paramName, val);
                        whereParts.push(`${meta.sqlExpr} = @${paramName}`);
                    } else if (op === 'GTE') {
                        request.input(paramName, meta.type === 'number' ? Number(val) : val);
                        whereParts.push(meta.type === 'date' ? `CAST(${meta.sqlExpr} AS DATE) >= CAST(@${paramName} AS DATE)` : `${meta.sqlExpr} >= @${paramName}`);
                    } else if (op === 'LTE') {
                        request.input(paramName, meta.type === 'number' ? Number(val) : val);
                        whereParts.push(meta.type === 'date' ? `CAST(${meta.sqlExpr} AS DATE) <= CAST(@${paramName} AS DATE)` : `${meta.sqlExpr} <= @${paramName}`);
                    }
                }

                const sqlQuery = `
                    SELECT TOP 2000 ${selectClause}
                    FROM ${source.sqlFrom}
                    WHERE ${whereParts.join(' AND ')}
                    ORDER BY ${source.defaultOrderSql}
                `;

                const res = await request.query(sqlQuery);
                return NextResponse.json({
                    success: true,
                    reportName,
                    columns: validCols.map(({ key, label, type, totalize }) => ({ key, label, type, totalize })),
                    data: res.recordset || []
                });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        // PostgreSQL
        const selectClause = validCols.map((c) => `${c.pgExpr} AS "${c.key}"`).join(', ');
        const whereParts: string[] = ['1=1'];
        const pgParams: any[] = [];

        for (const f of filters) {
            const meta = colMap.get(f.columnKey);
            if (!meta) continue;
            const rawVal = runtimeFilterValues[f.id || f.columnKey] ?? f.defaultValue ?? '';
            const val = String(rawVal).trim();
            if (!val) continue;

            const op = (f.operator || 'CONTAINS').toUpperCase();
            if (op === 'CONTAINS') {
                pgParams.push(`%${val}%`);
                whereParts.push(`CAST(${meta.pgExpr} AS TEXT) ILIKE $${pgParams.length}`);
            } else if (op === 'EQUALS') {
                pgParams.push(val);
                whereParts.push(`CAST(${meta.pgExpr} AS TEXT) = $${pgParams.length}`);
            } else if (op === 'GTE') {
                pgParams.push(meta.type === 'number' ? Number(val) : val);
                whereParts.push(meta.type === 'date' ? `${meta.pgExpr}::date >= $${pgParams.length}::date` : `${meta.pgExpr} >= $${pgParams.length}`);
            } else if (op === 'LTE') {
                pgParams.push(meta.type === 'number' ? Number(val) : val);
                whereParts.push(meta.type === 'date' ? `${meta.pgExpr}::date <= $${pgParams.length}::date` : `${meta.pgExpr} <= $${pgParams.length}`);
            }
        }

        const pgQuery = `
            SELECT ${selectClause}
            FROM ${source.pgFrom}
            WHERE ${whereParts.join(' AND ')}
            ORDER BY ${source.defaultOrderPg}
            LIMIT 2000
        `;

        const rows = await executePostgresQuery(pgQuery, pgParams);
        return NextResponse.json({
            success: true,
            reportName,
            columns: validCols.map(({ key, label, type, totalize }) => ({ key, label, type, totalize })),
            data: rows
        });
    } catch (err: any) {
        console.error('[API_CUSTOM_REPORTS_EXECUTE_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
