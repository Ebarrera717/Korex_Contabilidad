import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';

function parseConfig(raw: any) {
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try {
        return JSON.parse(String(raw));
    } catch {
        return {};
    }
}

export async function GET() {
    try {
        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const res = await pool.request().query(`
                    SELECT [id], [name], [description], [module], [filtersJson], [createdAt], [updatedAt]
                    FROM dbo.[SavedReportQuery]
                    WHERE [module] = 'REPORT_DESIGNER' AND [isActive] = 1
                    ORDER BY [updatedAt] DESC, [id] DESC
                `);
                const rows = (res.recordset || []).map((r: any) => ({
                    ...r,
                    config: parseConfig(r.filtersJson)
                }));
                return NextResponse.json({ success: true, data: rows });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const rows = await executePostgresQuery(`
            SELECT id, name, description, module, "filtersJson", "createdAt", "updatedAt"
            FROM public."SavedReportQuery"
            WHERE module = 'REPORT_DESIGNER' AND "isActive" = true
            ORDER BY "updatedAt" DESC, id DESC
        `);
        return NextResponse.json({
            success: true,
            data: rows.map((r: any) => ({ ...r, config: parseConfig(r.filtersJson) }))
        });
    } catch (err: any) {
        console.error('[API_CUSTOM_REPORTS_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { id = null, name, description = '', baseTable, selectedColumns = [], filters = [] } = body;

        if (!name || !String(name).trim() || !baseTable || !Array.isArray(selectedColumns) || selectedColumns.length === 0) {
            return NextResponse.json(
                { success: false, message: 'Nombre, fuente de datos y al menos una columna son obligatorios.' },
                { status: 400 }
            );
        }

        const cleanName = String(name).trim();
        const configStr = JSON.stringify({ baseTable, selectedColumns, filters });
        let savedId = id ? Number(id) : null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                if (savedId) {
                    await pool
                        .request()
                        .input('id', savedId)
                        .input('name', cleanName)
                        .input('desc', description || null)
                        .input('cfg', configStr)
                        .query(`
                            UPDATE dbo.[SavedReportQuery]
                            SET [name] = @name, [description] = @desc, [filtersJson] = @cfg, [updatedAt] = GETDATE()
                            WHERE [id] = @id AND [module] = 'REPORT_DESIGNER'
                        `);
                } else {
                    const ins = await pool
                        .request()
                        .input('name', cleanName)
                        .input('desc', description || null)
                        .input('cfg', configStr)
                        .query(`
                            INSERT INTO dbo.[SavedReportQuery] ([name], [description], [module], [filtersJson])
                            OUTPUT INSERTED.id
                            VALUES (@name, @desc, 'REPORT_DESIGNER', @cfg)
                        `);
                    savedId = ins.recordset[0]?.id || null;
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            if (savedId) {
                await executePostgresQuery(
                    `UPDATE public."SavedReportQuery" SET name = $1, description = $2, "filtersJson" = $3::jsonb, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $4 AND module = 'REPORT_DESIGNER'`,
                    [cleanName, description || null, configStr, savedId]
                );
            } else {
                const rows = await executePostgresQuery(
                    `INSERT INTO public."SavedReportQuery" (name, description, module, "filtersJson") VALUES ($1, $2, 'REPORT_DESIGNER', $3::jsonb) RETURNING id`,
                    [cleanName, description || null, configStr]
                );
                savedId = rows[0]?.id || null;
            }
        }

        await recordTraceEvent({
            module: 'REPORTES_DISENADOR',
            screen: 'Diseñador de Reportes',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: id ? 'Plantilla de Reporte Actualizada' : 'Plantilla de Reporte Creada',
            affectedId: cleanName,
            inputData: body
        });

        return NextResponse.json({ success: true, id: savedId, message: 'Reporte guardado exitosamente.' });
    } catch (err: any) {
        console.error('[API_CUSTOM_REPORTS_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        if (!id) {
            return NextResponse.json({ success: false, message: 'ID requerido.' }, { status: 400 });
        }

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                await pool.request().input('id', Number(id)).query(`DELETE FROM dbo.[SavedReportQuery] WHERE [id] = @id AND [module] = 'REPORT_DESIGNER'`);
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            await executePostgresQuery(`DELETE FROM public."SavedReportQuery" WHERE id = $1 AND module = 'REPORT_DESIGNER'`, [Number(id)]);
        }

        return NextResponse.json({ success: true, message: 'Reporte eliminado.' });
    } catch (err: any) {
        console.error('[API_CUSTOM_REPORTS_DELETE_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
