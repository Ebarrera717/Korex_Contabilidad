import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/postgres';

function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): { ok: boolean; status: number; error?: string } {
    const secret = process.env.KOREX_WEBHOOK_SECRET;
    if (!secret) {
        return { ok: false, status: 503, error: 'KOREX_WEBHOOK_SECRET no configurada en el servidor' };
    }
    if (!signatureHeader || !/^[a-f0-9]{64}$/i.test(signatureHeader.trim())) {
        return { ok: false, status: 401, error: 'Firma HMAC de webhook ausente o con formato inválido' };
    }
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const actualBuf = Buffer.from(signatureHeader.trim().toLowerCase(), 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
        return { ok: false, status: 401, error: 'Firma HMAC de webhook inválida' };
    }
    return { ok: true, status: 200 };
}

export async function POST(request: NextRequest) {
    const startTime = Date.now();
    let endpointCode = 'UNKNOWN';
    let eventType = 'UNKNOWN';
    let body: {
        endpointCode?: string;
        eventType?: string;
        companyId?: number;
        entries?: unknown[];
        autoPost?: boolean;
        userId?: number;
    } | null = null;

    try {
        const rawBody = await request.text();
        const sigCheck = verifyWebhookSignature(rawBody, request.headers.get('x-korex-signature'));
        if (!sigCheck.ok) {
            return NextResponse.json({ success: false, error: sigCheck.error }, { status: sigCheck.status });
        }

        body = JSON.parse(rawBody);
        if (!body || typeof body !== 'object') {
            return NextResponse.json({ success: false, error: 'Payload JSON inválido' }, { status: 400 });
        }
        endpointCode = body.endpointCode || request.headers.get('x-endpoint-code') || 'EXTERNAL_ERP';
        eventType = body.eventType || 'COMPROBANTE_SYNC';

        const { companyId, entries, autoPost, userId } = body;

        if (!companyId || !entries || !Array.isArray(entries)) {
            const errorMsg = 'El payload debe contener companyId y entries (array)';
            const durationMs = Date.now() - startTime;

            await executeQuery(
                `CALL public."spIntegrationTransactionRegistrar"($1, 'INBOUND', $2, $3::jsonb, $4::jsonb, 400, $5, 'ERROR', $6, NULL)`,
                [endpointCode, eventType, JSON.stringify(body), JSON.stringify({ error: errorMsg }), durationMs, errorMsg]
            );

            return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
        }

        // Ejecutar ingesta de comprobantes
        const importRes = await executeQuery(
            `CALL public."spBatchImportComprobantes"($1, $2::jsonb, $3, $4, NULL, NULL, NULL, NULL)`,
            [companyId, JSON.stringify(entries), autoPost !== false, userId || 1]
        );

        const totalRows = importRes.rows[0]?.p_total_rows || entries.length;
        const successRows = importRes.rows[0]?.p_success_rows || 0;
        const failedRows = importRes.rows[0]?.p_failed_rows || 0;
        const errors = importRes.rows[0]?.p_errors || [];

        const responsePayload = {
            success: failedRows === 0,
            totalRows,
            successRows,
            failedRows,
            errors
        };

        const durationMs = Date.now() - startTime;
        const txStatus = failedRows === 0 ? 'SUCCESS' : (successRows > 0 ? 'PARTIAL' : 'ERROR');

        const txRes = await executeQuery(
            `CALL public."spIntegrationTransactionRegistrar"($1, 'INBOUND', $2, $3::jsonb, $4::jsonb, 200, $5, $6, $7, NULL)`,
            [endpointCode, eventType, JSON.stringify(body), JSON.stringify(responsePayload), durationMs, txStatus, failedRows > 0 ? 'Errores en comprobantes' : null]
        );

        return NextResponse.json({
            ...responsePayload,
            txCode: txRes.rows[0]?.p_tx_code
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Error interno procesando webhook';
        const durationMs = Date.now() - startTime;
        await executeQuery(
            `CALL public."spIntegrationTransactionRegistrar"($1, 'INBOUND', $2, $3::jsonb, $4::jsonb, 500, $5, 'ERROR', $6, NULL)`,
            [endpointCode, eventType, JSON.stringify(body || {}), JSON.stringify({ error: message }), durationMs, message]
        );

        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}
