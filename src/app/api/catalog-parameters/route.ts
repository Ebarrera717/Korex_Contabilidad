import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { executeSQLServerProcedure, getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';
import mssql from 'mssql';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const category = searchParams.get('category') || null;
        const onlyActive = searchParams.get('onlyActive') === 'true';

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                let query = `SELECT [id], [category], [code], [name], [dianCode], [description], [extraJson], [sortOrder], [isSystem], [isActive] FROM dbo.[AccountingCatalogParameter] WHERE 1=1`;
                if (category) {
                    request.input('cat', category.trim().toUpperCase());
                    query += ` AND [category] = @cat`;
                }
                if (onlyActive) {
                    query += ` AND [isActive] = 1`;
                }
                query += ` ORDER BY [category] ASC, [sortOrder] ASC, [name] ASC`;
                const res = await request.query(query);
                return NextResponse.json({ success: true, data: res.recordset || [] });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const data = await executePostgresQuery(
            'SELECT * FROM public."fnCatalogParameterListar"($1, $2)',
            [category ? category.trim().toUpperCase() : null, onlyActive]
        );
        return NextResponse.json({ success: true, data });
    } catch (err: any) {
        console.error('[API_CATALOG_PARAM_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            id = null,
            category,
            code,
            name,
            dianCode = null,
            description = null,
            extraJson = null,
            sortOrder = 0,
            isActive = true
        } = body;

        if (!category || !code || !name) {
            return NextResponse.json(
                { success: false, message: 'Categoría, código y nombre son obligatorios.' },
                { status: 400 }
            );
        }

        const extraStr = extraJson ? (typeof extraJson === 'string' ? extraJson : JSON.stringify(extraJson)) : null;
        let savedId = id || null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                request.input('p_id', id ? Number(id) : null);
                request.input('p_category', category.trim().toUpperCase());
                request.input('p_code', code.trim());
                request.input('p_name', name.trim());
                request.input('p_dian_code', dianCode ? String(dianCode).trim() : null);
                request.input('p_description', description || null);
                request.input('p_extra_json', extraStr);
                request.input('p_sort_order', Number(sortOrder) || 0);
                request.input('p_is_active', isActive !== false ? 1 : 0);
                request.output('p_out_id', mssql.Int);
                const result = await request.execute('dbo.spCatalogParameterGuardar');
                savedId = result.output?.p_out_id || savedId;
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            const rows = await executePostgresQuery(
                'CALL public."spCatalogParameterGuardar"($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)',
                [
                    id ? Number(id) : null,
                    category.trim().toUpperCase(),
                    code.trim(),
                    name.trim(),
                    dianCode ? String(dianCode).trim() : null,
                    description || null,
                    extraStr,
                    Number(sortOrder) || 0,
                    isActive !== false,
                    null
                ]
            );
            savedId = rows[0]?.p_out_id || savedId;
        }

        await recordTraceEvent({
            module: 'PARAMETROS_CATALOGO',
            screen: 'Parámetros Contables y Fiscales',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: id ? 'Parámetro Actualizado' : 'Parámetro Creado',
            affectedId: `${category}:${code}`,
            inputData: body
        });

        return NextResponse.json({
            success: true,
            id: savedId,
            message: 'Parámetro guardado exitosamente.'
        });
    } catch (err: any) {
        console.error('[API_CATALOG_PARAM_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
