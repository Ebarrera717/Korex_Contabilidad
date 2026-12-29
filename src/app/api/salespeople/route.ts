import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const onlyActive = searchParams.get('onlyActive') === 'true';

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const query = `
                    SELECT [id], [code], [name], [documentNumber], [email], [phone], [commissionRate], [isActive]
                    FROM dbo.[Salesperson]
                    ${onlyActive ? 'WHERE [isActive] = 1' : ''}
                    ORDER BY [name] ASC
                `;
                const res = await pool.request().query(query);
                return NextResponse.json({ success: true, data: res.recordset || [] });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const data = await executePostgresQuery(
            `SELECT id, code, name, "documentNumber", email, phone, "commissionRate", "isActive"
             FROM public."Salesperson"
             ${onlyActive ? 'WHERE "isActive" = true' : ''}
             ORDER BY name ASC`
        );
        return NextResponse.json({ success: true, data });
    } catch (err: any) {
        console.error('[API_SALESPEOPLE_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { id, code, name, documentNumber, email, phone, commissionRate, isActive } = body;

        if (!code || !name) {
            return NextResponse.json({ success: false, message: 'Código y Nombre del vendedor son obligatorios.' }, { status: 400 });
        }

        const cleanCode = String(code).trim().toUpperCase();
        const cleanName = String(name).trim();
        const rate = Number(commissionRate || 0);
        const active = isActive !== undefined ? Boolean(isActive) : true;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const reqSql = pool.request()
                    .input('id', id ? Number(id) : null)
                    .input('code', cleanCode)
                    .input('name', cleanName)
                    .input('doc', documentNumber ? String(documentNumber).trim() : null)
                    .input('email', email ? String(email).trim() : null)
                    .input('phone', phone ? String(phone).trim() : null)
                    .input('rate', rate)
                    .input('active', active ? 1 : 0);

                if (id) {
                    await reqSql.query(`
                        UPDATE dbo.[Salesperson]
                        SET [code]=@code, [name]=@name, [documentNumber]=@doc, [email]=@email, [phone]=@phone,
                            [commissionRate]=@rate, [isActive]=@active, [updatedAt]=GETDATE()
                        WHERE [id]=@id
                    `);
                } else {
                    await reqSql.query(`
                        INSERT INTO dbo.[Salesperson] ([code], [name], [documentNumber], [email], [phone], [commissionRate], [isActive], [createdAt], [updatedAt])
                        VALUES (@code, @name, @doc, @email, @phone, @rate, @active, GETDATE(), GETDATE())
                    `);
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            if (id) {
                await executePostgresQuery(
                    `UPDATE public."Salesperson"
                     SET code=$1, name=$2, "documentNumber"=$3, email=$4, phone=$5, "commissionRate"=$6, "isActive"=$7, "updatedAt"=CURRENT_TIMESTAMP
                     WHERE id=$8`,
                    [cleanCode, cleanName, documentNumber || null, email || null, phone || null, rate, active, Number(id)]
                );
            } else {
                await executePostgresQuery(
                    `INSERT INTO public."Salesperson" (code, name, "documentNumber", email, phone, "commissionRate", "isActive", "createdAt", "updatedAt")
                     VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
                    [cleanCode, cleanName, documentNumber || null, email || null, phone || null, rate, active]
                );
            }
        }

        await recordTraceEvent({
            module: 'MAESTROS',
            screen: 'Vendedores',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: id ? 'Vendedor Actualizado' : 'Vendedor Creado',
            affectedId: cleanCode,
            inputData: body
        });

        return NextResponse.json({ success: true, message: 'Vendedor guardado exitosamente.' });
    } catch (err: any) {
        console.error('[API_SALESPEOPLE_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
