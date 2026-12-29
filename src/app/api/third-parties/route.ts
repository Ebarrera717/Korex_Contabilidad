import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { calculateVerificationDigit } from '@/lib/dian-utils';
import { recordTraceEvent } from '@/lib/traceability';
import mssql from 'mssql';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const search = searchParams.get('search') || null;
        const roleFilter = searchParams.get('role') || null;
        const isActiveStr = searchParams.get('isActive');
        const isActive = isActiveStr !== null ? isActiveStr === 'true' : null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                let query = `SELECT * FROM dbo.[ThirdParty] WHERE 1=1`;
                if (search) {
                    request.input('search', `%${search}%`);
                    query += ` AND ([documentNumber] LIKE @search OR [fullName] LIKE @search OR [tradeName] LIKE @search)`;
                }
                if (isActive !== null) query += ` AND [isActive] = ${isActive ? 1 : 0}`;
                if (roleFilter === 'CUSTOMER') query += ` AND [isCustomer] = 1`;
                if (roleFilter === 'SUPPLIER') query += ` AND [isSupplier] = 1`;
                if (roleFilter === 'EMPLOYEE') query += ` AND [isEmployee] = 1`;
                if (roleFilter === 'PARTNER') query += ` AND [isPartner] = 1`;
                query += ` ORDER BY [fullName] ASC`;

                const res = await request.query(query);
                const thirdParties = res.recordset || [];

                const subRes = await pool.request().query(
                    `SELECT * FROM dbo.[ThirdPartySubdivision] ORDER BY [subdivisionType] ASC, [code] ASC`
                );
                const subdivisions = subRes.recordset || [];

                const subMap = new Map<number, any[]>();
                for (const sub of subdivisions) {
                    const list = subMap.get(sub.thirdPartyId) || [];
                    list.push(sub);
                    subMap.set(sub.thirdPartyId, list);
                }

                const enriched = thirdParties.map((tp: any) => {
                    const subs = subMap.get(tp.id) || [];
                    return {
                        ...tp,
                        subdivisions: subs,
                        customerCount: subs.filter((s: any) => s.subdivisionType === 'CUSTOMER' && s.isActive).length,
                        supplierCount: subs.filter((s: any) => s.subdivisionType === 'SUPPLIER' && s.isActive).length
                    };
                });

                return NextResponse.json({ success: true, data: enriched });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        const thirdParties = await executePostgresQuery(
            'SELECT * FROM public."fnThirdPartyListar"($1, $2, $3)',
            [search, roleFilter, isActive]
        );
        const subdivisions = await executePostgresQuery(
            'SELECT * FROM public."fnThirdPartySubdivisionListar"(NULL, NULL)'
        );

        const subMap = new Map<number, any[]>();
        for (const sub of subdivisions) {
            const list = subMap.get(sub.thirdPartyId) || [];
            list.push(sub);
            subMap.set(sub.thirdPartyId, list);
        }

        const enriched = thirdParties.map((tp: any) => {
            const subs = subMap.get(tp.id) || [];
            return {
                ...tp,
                subdivisions: subs,
                customerCount: subs.filter((s: any) => s.subdivisionType === 'CUSTOMER' && s.isActive).length,
                supplierCount: subs.filter((s: any) => s.subdivisionType === 'SUPPLIER' && s.isActive).length
            };
        });

        return NextResponse.json({ success: true, data: enriched });
    } catch (err: any) {
        console.error('[API_THIRD_PARTY_GET_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            id, documentType, documentNumber, verificationDigit, businessName,
            firstName, secondName, firstLastName, secondLastName, personType,
            address, city, state, country, phone, email,
            isCustomer, isSupplier, isEmployee, isPartner, isOther,
            taxRegime, fiscalResponsibilities, isActive,
            tradeName, billingEmail, postalCode, municipalityCode, departmentCode,
            countryCode, ciiuCode, mercantileRegistration, mobilePhone, taxpayerType,
            subdivisions = [], deletedSubdivisionIds = []
        } = body;

        if (!documentNumber) {
            return NextResponse.json({ success: false, message: 'Número de Documento es obligatorio.' }, { status: 400 });
        }

        if (Array.isArray(subdivisions)) {
            for (const sub of subdivisions) {
                if (String(sub?.subdivisionType || '').trim().toUpperCase() === 'CUSTOMER' && (!sub.salespersonId || Number(sub.salespersonId) <= 0)) {
                    return NextResponse.json(
                        { success: false, message: `El cliente "${sub.name || sub.code || ''}" requiere un vendedor asignado.` },
                        { status: 400 }
                    );
                }
            }
        }

        let finalDv = verificationDigit;
        if ((!finalDv || String(finalDv).trim() === '') && (documentType === 'NIT' || personType === 'JURIDICA')) {
            finalDv = calculateVerificationDigit(documentNumber);
        }

        const hasCustomers = Array.isArray(subdivisions) && subdivisions.some((s: any) => s.subdivisionType === 'CUSTOMER' && s.isActive !== false);
        const hasSuppliers = Array.isArray(subdivisions) && subdivisions.some((s: any) => s.subdivisionType === 'SUPPLIER' && s.isActive !== false);
        const effectiveIsCustomer = hasCustomers || Boolean(isCustomer);
        const effectiveIsSupplier = hasSuppliers || Boolean(isSupplier);

        let thirdPartyId: number | null = id ? Number(id) : null;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                request.input('p_id', thirdPartyId);
                request.input('p_document_type', documentType || 'NIT');
                request.input('p_document_number', documentNumber);
                request.input('p_verification_digit', finalDv || null);
                request.input('p_business_name', businessName || null);
                request.input('p_first_name', firstName || null);
                request.input('p_second_name', secondName || null);
                request.input('p_first_last_name', firstLastName || null);
                request.input('p_second_last_name', secondLastName || null);
                request.input('p_person_type', personType || 'JURIDICA');
                request.input('p_address', address || null);
                request.input('p_city', city || null);
                request.input('p_state', state || null);
                request.input('p_country', country || 'Colombia');
                request.input('p_phone', phone || null);
                request.input('p_email', email || null);
                request.input('p_is_customer', effectiveIsCustomer ? 1 : 0);
                request.input('p_is_supplier', effectiveIsSupplier ? 1 : 0);
                request.input('p_is_employee', isEmployee ? 1 : 0);
                request.input('p_is_partner', isPartner ? 1 : 0);
                request.input('p_is_other', isOther ? 1 : 0);
                request.input('p_tax_regime', taxRegime || null);
                request.input('p_fiscal_resp', fiscalResponsibilities || null);
                request.input('p_is_active', isActive !== undefined ? (isActive ? 1 : 0) : 1);
                request.input('p_trade_name', tradeName || null);
                request.input('p_billing_email', billingEmail || null);
                request.input('p_postal_code', postalCode || null);
                request.input('p_municipality_code', municipalityCode || null);
                request.input('p_department_code', departmentCode || null);
                request.input('p_country_code', countryCode || 'CO');
                request.input('p_ciiu_code', ciiuCode || null);
                request.input('p_mercantile_registration', mercantileRegistration || null);
                request.input('p_mobile_phone', mobilePhone || null);
                request.input('p_taxpayer_type', taxpayerType || (personType === 'NATURAL' ? '2' : '1'));
                request.output('p_out_id', mssql.Int);

                const result = await request.execute('dbo.spThirdPartyGuardar');
                thirdPartyId = result.output?.p_out_id || thirdPartyId;

                if (thirdPartyId && Array.isArray(deletedSubdivisionIds)) {
                    for (const delId of deletedSubdivisionIds) {
                        if (delId) {
                            await pool.request().input('p_id', Number(delId)).execute('dbo.spThirdPartySubdivisionEliminar');
                        }
                    }
                }

                if (thirdPartyId && Array.isArray(subdivisions)) {
                    for (const sub of subdivisions) {
                        if (!sub.code || !sub.name || !sub.subdivisionType) continue;
                        const subReq = pool.request();
                        subReq.input('p_id', sub.id ? Number(sub.id) : null);
                        subReq.input('p_third_party_id', thirdPartyId);
                        subReq.input('p_subdivision_type', sub.subdivisionType);
                        subReq.input('p_code', sub.code);
                        subReq.input('p_name', sub.name);
                        subReq.input('p_commercial_name', sub.commercialName || null);
                        subReq.input('p_branch_address', sub.branchAddress || null);
                        subReq.input('p_city', sub.city || null);
                        subReq.input('p_municipality_code', sub.municipalityCode || null);
                        subReq.input('p_phone', sub.phone || null);
                        subReq.input('p_contact_name', sub.contactName || null);
                        subReq.input('p_billing_email', sub.billingEmail || null);
                        subReq.input('p_payment_term_code', sub.paymentTermCode || null);
                        subReq.input('p_payment_days', Number(sub.paymentDays) || 0);
                        subReq.input('p_credit_limit', Number(sub.creditLimit) || 0);
                        subReq.input('p_account_id', sub.accountId ? Number(sub.accountId) : null);
                        subReq.input('p_apply_retefuente', sub.applyRetefuente !== false ? 1 : 0);
                        subReq.input('p_apply_reteica', sub.applyReteica ? 1 : 0);
                        subReq.input('p_apply_reteiva', sub.applyReteiva ? 1 : 0);
                        subReq.input('p_price_list', sub.priceList || null);
                        subReq.input('p_notes', sub.notes || null);
                        subReq.input('p_is_active', sub.isActive !== false ? 1 : 0);
                        subReq.output('p_out_id', mssql.Int);
                        const subRes = await subReq.execute('dbo.spThirdPartySubdivisionGuardar');
                        const savedSubId = subRes.output?.p_out_id || (sub.id ? Number(sub.id) : null);
                        if (savedSubId) {
                            await pool.request()
                                .input('subId', savedSubId)
                                .input('spId', sub.salespersonId ? Number(sub.salespersonId) : null)
                                .query('UPDATE dbo.[ThirdPartySubdivision] SET [salespersonId]=@spId WHERE [id]=@subId');
                        }
                    }
                }
            } finally {
                await pool.close().catch(() => {});
            }
        } else {
            const rows = await executePostgresQuery(
                'CALL public."spThirdPartyGuardar"($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35)',
                [
                    thirdPartyId, documentType || 'NIT', documentNumber, finalDv || null, businessName || null,
                    firstName || null, secondName || null, firstLastName || null, secondLastName || null,
                    personType || 'JURIDICA', address || null, city || null, state || null, country || 'Colombia',
                    phone || null, email || null, effectiveIsCustomer, effectiveIsSupplier, Boolean(isEmployee),
                    Boolean(isPartner), Boolean(isOther), taxRegime || null, fiscalResponsibilities || null,
                    isActive !== undefined ? isActive : true,
                    tradeName || null, billingEmail || null, postalCode || null, municipalityCode || null,
                    departmentCode || null, countryCode || 'CO', ciiuCode || null, mercantileRegistration || null,
                    mobilePhone || null, taxpayerType || (personType === 'NATURAL' ? '2' : '1'), null
                ]
            );
            thirdPartyId = rows[0]?.p_out_id || thirdPartyId;

            if (thirdPartyId && Array.isArray(deletedSubdivisionIds)) {
                for (const delId of deletedSubdivisionIds) {
                    if (delId) {
                        await executePostgresQuery('CALL public."spThirdPartySubdivisionEliminar"($1)', [Number(delId)]);
                    }
                }
            }

            if (thirdPartyId && Array.isArray(subdivisions)) {
                for (const sub of subdivisions) {
                    if (!sub.code || !sub.name || !sub.subdivisionType) continue;
                    const subRows = await executePostgresQuery(
                        'CALL public."spThirdPartySubdivisionGuardar"($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)',
                        [
                            sub.id ? Number(sub.id) : null,
                            thirdPartyId,
                            sub.subdivisionType,
                            sub.code,
                            sub.name,
                            sub.commercialName || null,
                            sub.branchAddress || null,
                            sub.city || null,
                            sub.municipalityCode || null,
                            sub.phone || null,
                            sub.contactName || null,
                            sub.billingEmail || null,
                            sub.paymentTermCode || null,
                            Number(sub.paymentDays) || 0,
                            Number(sub.creditLimit) || 0,
                            sub.accountId ? Number(sub.accountId) : null,
                            sub.applyRetefuente !== false,
                            Boolean(sub.applyReteica),
                            Boolean(sub.applyReteiva),
                            sub.priceList || null,
                            sub.notes || null,
                            sub.isActive !== false,
                            null
                        ]
                    );
                    const savedSubId = subRows[0]?.p_out_id || (sub.id ? Number(sub.id) : null);
                    if (savedSubId) {
                        await executePostgresQuery(
                            'UPDATE public."ThirdPartySubdivision" SET "salespersonId"=$1 WHERE id=$2',
                            [sub.salespersonId ? Number(sub.salespersonId) : null, savedSubId]
                        );
                    }
                }
            }
        }

        await recordTraceEvent({
            module: 'TERCEROS',
            screen: 'Maestro de Terceros',
            action: id ? 'UPDATE' : 'INSERT',
            eventType: id ? 'UPDATE' : 'INSERT',
            stepName: id ? 'Tercero Actualizado' : 'Tercero Creado',
            affectedId: documentNumber,
            inputData: body
        });

        return NextResponse.json({
            success: true,
            id: thirdPartyId,
            message: 'Tercero y subdivisiones guardados exitosamente.',
            calculatedDv: finalDv
        });
    } catch (err: any) {
        console.error('[API_THIRD_PARTY_POST_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
