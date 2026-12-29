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
                    SELECT [id], [code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [requiresSalesperson], [isActive]
                    FROM dbo.[AccountTypeRule]
                    ${onlyActive ? 'WHERE [isActive] = 1' : ''}
                    ORDER BY [code] ASC
                `;
                const res = await pool.request().query(query);
                return NextResponse.json({ success: true, data: res.recordset || [] });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const data = await executePostgresQuery(
            `SELECT id, code, name, "requiresThirdParty", "requiresCostCenter", "requiresInvoice", "requiresDueDate", "requiresSalesperson", "isActive"
             FROM public."AccountTypeRule"
             ${onlyActive ? 'WHERE "isActive" = true' : ''}
             ORDER BY code ASC`
        );
        return NextResponse.json({ success: true, data });
    } catch (err: any) {
        console.error('[API_ACCOUNT_TYPES_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            id, code, name, requiresThirdParty, requiresCostCenter,
            requiresInvoice, requiresDueDate, requiresSalesperson, isActive
        } = body;

        if (!code || !name) {
            return NextResponse.json({ success: false, message: 'Código y Nombre del Tipo de Cuenta son obligatorios.' }, { status: 400 });
        }

        const cleanCode = String(code).trim().toUpperCase();
        const cleanName = String(name).trim();
        const reqThird = Boolean(requiresThirdParty);
        const reqCc = Boolean(requiresCostCenter);
        const reqInv = Boolean(requiresInvoice);
        const reqDue = Boolean(requiresDueDate);
        const reqSp = Boolean(requiresSalesperson);
        const active = isActive !== undefined ? Boolean(isActive) : true;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const reqSql = pool.request()
                    .input('id', id ? Number(id) : null)
                    .input('code', cleanCode)
                    .input('name', cleanName)
                    .input('reqThird', reqThird ? 1 : 0)
                    .input('reqCc', reqCc ? 1 : 0)
                    .input('reqInv', reqInv ? 1 : 0)
                    .input('reqDue', reqDue ? 1 : 0)
                    .input('reqSp', reqSp ? 1 : 0)
                    .input('active', active ? 1 : 0);

                if (id) {
                    await reqSql.query(`
                        UPDATE dbo.[AccountTypeRule]
                        SET [code]=@code, [name]=@name, [requiresThirdParty]=@reqThird, [requiresCostCenter]=@reqCc,
                            [requiresInvoice]=@reqInv, [requiresDueDate]=@reqDue, [requiresSalesperson]=@reqSp, [isActive]=@active, [updatedAt]=GETDATE()
                        WHERE [id]=@id
                    `);
                } else {
                    await reqSql.query(`
                        INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [requiresSalesperson], [isActive], [createdAt], [updatedAt])
                        VALUES (@code, @name, @reqThird, @reqCc, @reqInv, @reqDue, @reqSp, @active, GETDATE(), GETDATE())
                    `);
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            if (id) {
                await executePostgresQuery(
                    `UPDATE public."AccountTypeRule"
                     SET code=$1, name=$2, "requiresThirdParty"=$3, "requiresCostCenter"=$4, "requiresInvoice"=$5, "requiresDueDate"=$6, "requiresSalesperson"=$7, "isActive"=$8, "updatedAt"=CURRENT_TIMESTAMP
                     WHERE id=$9`,
                    [cleanCode, cleanName, reqThird, reqCc, reqInv, reqDue, reqSp, active, Number(id)]
                );
            } else {
                await executePostgresQuery(
                    `INSERT INTO public."AccountTypeRule" (code, name, "requiresThirdParty", "requiresCostCenter", "requiresInvoice", "requiresDueDate", "requiresSalesperson", "isActive", "createdAt", "updatedAt")
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
                    [cleanCode, cleanName, reqThird, reqCc, reqInv, reqDue, reqSp, active]
                );
            }
        }

        await recordTraceEvent({
            module: 'PUC',
            screen: 'Tipos de Cuenta',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: id ? 'Tipo de Cuenta Actualizado' : 'Tipo de Cuenta Creado',
            affectedId: cleanCode,
            inputData: body
        });

        return NextResponse.json({ success: true, message: 'Tipo de cuenta guardado exitosamente.' });
    } catch (err: any) {
        console.error('[API_ACCOUNT_TYPES_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
