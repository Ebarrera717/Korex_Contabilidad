import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';

function parseFilters(raw: any) {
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
                    WHERE [isActive] = 1
                    ORDER BY [name] ASC
                `);
                const rows = (res.recordset || []).map((r: any) => ({
                    ...r,
                    filters: parseFilters(r.filtersJson)
                }));
                return NextResponse.json({ success: true, data: rows });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const rows = await executePostgresQuery(`
            SELECT id, name, description, module, "filtersJson", "createdAt", "updatedAt"
            FROM public."SavedReportQuery"
            WHERE "isActive" = true
            ORDER BY name ASC
        `);
        return NextResponse.json({
            success: true,
            data: rows.map((r: any) => ({ ...r, filters: parseFilters(r.filtersJson) }))
        });
    } catch (err: any) {
        console.error('[API_SAVED_QUERIES_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { id = null, name, description = '', filters = {} } = body;

        if (!name || !String(name).trim()) {
            return NextResponse.json({ success: false, message: 'El nombre de la consulta es obligatorio.' }, { status: 400 });
        }

        const cleanName = String(name).trim();
        const filtersStr = JSON.stringify(filters || {});

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                if (id) {
                    await pool
                        .request()
                        .input('id', Number(id))
                        .input('name', cleanName)
                        .input('desc', description || null)
                        .input('filters', filtersStr)
                        .query(`
                            UPDATE dbo.[SavedReportQuery]
                            SET [name] = @name, [description] = @desc, [filtersJson] = @filters, [updatedAt] = GETDATE()
                            WHERE [id] = @id
                        `);
                } else {
                    await pool
                        .request()
                        .input('name', cleanName)
                        .input('desc', description || null)
                        .input('filters', filtersStr)
                        .query(`
                            INSERT INTO dbo.[SavedReportQuery] ([name], [description], [filtersJson])
                            VALUES (@name, @desc, @filters)
                        `);
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            if (id) {
                await executePostgresQuery(
                    `UPDATE public."SavedReportQuery" SET name = $1, description = $2, "filtersJson" = $3::jsonb, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $4`,
                    [cleanName, description || null, filtersStr, Number(id)]
                );
            } else {
                await executePostgresQuery(
                    `INSERT INTO public."SavedReportQuery" (name, description, "filtersJson") VALUES ($1, $2, $3::jsonb)`,
                    [cleanName, description || null, filtersStr]
                );
            }
        }

        return NextResponse.json({ success: true, message: 'Consulta recurrente guardada exitosamente.' });
    } catch (err: any) {
        console.error('[API_SAVED_QUERIES_POST_ERROR]', err);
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
                await pool.request().input('id', Number(id)).query(`DELETE FROM dbo.[SavedReportQuery] WHERE [id] = @id`);
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            await executePostgresQuery(`DELETE FROM public."SavedReportQuery" WHERE id = $1`, [Number(id)]);
        }

        return NextResponse.json({ success: true, message: 'Consulta eliminada.' });
    } catch (err: any) {
        console.error('[API_SAVED_QUERIES_DELETE_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
