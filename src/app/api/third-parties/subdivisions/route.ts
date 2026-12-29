import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';
import mssql from 'mssql';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const thirdPartyId = searchParams.get('thirdPartyId') ? Number(searchParams.get('thirdPartyId')) : null;
        const type = searchParams.get('type') || null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                let query = `SELECT * FROM dbo.[ThirdPartySubdivision] WHERE 1=1`;
                if (thirdPartyId) {
                    request.input('tpId', thirdPartyId);
                    query += ` AND [thirdPartyId] = @tpId`;
                }
                if (type) {
                    request.input('subType', type.trim().toUpperCase());
                    query += ` AND [subdivisionType] = @subType`;
                }
                query += ` ORDER BY [subdivisionType] ASC, [code] ASC`;
                const res = await request.query(query);
                return NextResponse.json({ success: true, data: res.recordset || [] });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const data = await executePostgresQuery(
            'SELECT * FROM public."fnThirdPartySubdivisionListar"($1, $2)',
            [thirdPartyId, type ? type.trim().toUpperCase() : null]
        );
        return NextResponse.json({ success: true, data });
    } catch (err: any) {
        console.error('[API_TP_SUBDIV_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            id = null,
            thirdPartyId,
            subdivisionType,
            code,
            name,
            commercialName = null,
            branchAddress = null,
            city = null,
            municipalityCode = null,
            phone = null,
            contactName = null,
            billingEmail = null,
            paymentTermCode = null,
            paymentDays = 0,
            creditLimit = 0,
            accountId = null,
            applyRetefuente = true,
            applyReteica = false,
            applyReteiva = false,
            priceList = null,
            notes = null,
            isActive = true,
            salespersonId = null
        } = body;

        if (!thirdPartyId || !subdivisionType || !code || !name) {
            return NextResponse.json(
                { success: false, message: 'Tercero, tipo de subdivisión, código y nombre son obligatorios.' },
                { status: 400 }
            );
        }

        if (subdivisionType.trim().toUpperCase() === 'CUSTOMER' && (!salespersonId || Number(salespersonId) <= 0)) {
            return NextResponse.json(
                { success: false, message: 'Para crear o actualizar un Cliente es obligatorio asignar un Vendedor.' },
                { status: 400 }
            );
        }

        let savedId = id || null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                request.input('p_id', id ? Number(id) : null);
                request.input('p_third_party_id', Number(thirdPartyId));
                request.input('p_subdivision_type', subdivisionType.trim().toUpperCase());
                request.input('p_code', code.trim());
                request.input('p_name', name.trim());
                request.input('p_commercial_name', commercialName || null);
                request.input('p_branch_address', branchAddress || null);
                request.input('p_city', city || null);
                request.input('p_municipality_code', municipalityCode || null);
                request.input('p_phone', phone || null);
                request.input('p_contact_name', contactName || null);
                request.input('p_billing_email', billingEmail || null);
                request.input('p_payment_term_code', paymentTermCode || null);
                request.input('p_payment_days', Number(paymentDays) || 0);
                request.input('p_credit_limit', Number(creditLimit) || 0);
                request.input('p_account_id', accountId ? Number(accountId) : null);
                request.input('p_apply_retefuente', applyRetefuente !== false ? 1 : 0);
                request.input('p_apply_reteica', applyReteica ? 1 : 0);
                request.input('p_apply_reteiva', applyReteiva ? 1 : 0);
                request.input('p_price_list', priceList || null);
                request.input('p_notes', notes || null);
                request.input('p_is_active', isActive !== false ? 1 : 0);
                request.output('p_out_id', mssql.Int);
                const result = await request.execute('dbo.spThirdPartySubdivisionGuardar');
                savedId = result.output?.p_out_id || savedId;
                if (savedId) {
                    await pool.request()
                        .input('subId', Number(savedId))
                        .input('spId', salespersonId ? Number(salespersonId) : null)
                        .query('UPDATE dbo.[ThirdPartySubdivision] SET [salespersonId]=@spId WHERE [id]=@subId');
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            const rows = await executePostgresQuery(
                'CALL public."spThirdPartySubdivisionGuardar"($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)',
                [
                    id ? Number(id) : null,
                    Number(thirdPartyId),
                    subdivisionType.trim().toUpperCase(),
                    code.trim(),
                    name.trim(),
                    commercialName || null,
                    branchAddress || null,
                    city || null,
                    municipalityCode || null,
                    phone || null,
                    contactName || null,
                    billingEmail || null,
                    paymentTermCode || null,
                    Number(paymentDays) || 0,
                    Number(creditLimit) || 0,
                    accountId ? Number(accountId) : null,
                    applyRetefuente !== false,
                    Boolean(applyReteica),
                    Boolean(applyReteiva),
                    priceList || null,
                    notes || null,
                    isActive !== false,
                    null
                ]
            );
            savedId = rows[0]?.p_out_id || savedId;
            if (savedId) {
                await executePostgresQuery(
                    'UPDATE public."ThirdPartySubdivision" SET "salespersonId"=$1 WHERE id=$2',
                    [salespersonId ? Number(salespersonId) : null, Number(savedId)]
                );
            }
        }

        await recordTraceEvent({
            module: 'TERCEROS_SUBDIVISION',
            screen: 'Maestro de Terceros',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: `Subdivisión ${subdivisionType} guardada`,
            affectedId: `${thirdPartyId}:${code}`,
            inputData: body
        });

        return NextResponse.json({ success: true, id: savedId, message: 'Subdivisión guardada exitosamente.' });
    } catch (err: any) {
        console.error('[API_TP_SUBDIV_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        if (!id) {
            return NextResponse.json({ success: false, message: 'ID de subdivisión requerido.' }, { status: 400 });
        }

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                await pool.request().input('p_id', Number(id)).execute('dbo.spThirdPartySubdivisionEliminar');
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            await executePostgresQuery('CALL public."spThirdPartySubdivisionEliminar"($1)', [Number(id)]);
        }

        return NextResponse.json({ success: true, message: 'Subdivisión eliminada.' });
    } catch (err: any) {
        console.error('[API_TP_SUBDIV_DELETE_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
