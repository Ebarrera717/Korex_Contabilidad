import { NextRequest, NextResponse } from 'next/server';
import { activateAgencyPairing, getAgencyPairingConfig } from '@/lib/agency-pairing';

export async function GET() {
  try {
    const cfg = await getAgencyPairingConfig();
    if (!cfg || !cfg.enabled) {
      return NextResponse.json({ enabled: false });
    }
    return NextResponse.json({
      enabled: true,
      source: cfg.source,
      companyId: cfg.companyId,
      userId: cfg.userId,
      target: cfg.target,
      updatedAt: cfg.updatedAt || null,
      origin: cfg.origin || 'DATABASE',
    });
  } catch (err) {
    return NextResponse.json(
      { enabled: false, error: err instanceof Error ? err.message : 'Error consultando emparejamiento' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const originUrl =
      typeof body?.originUrl === 'string' && body.originUrl.trim().startsWith('http')
        ? body.originUrl.trim()
        : req.nextUrl.origin;

    const companyId = body?.companyId ? Number(body.companyId) : undefined;
    const userId = body?.userId ? Number(body.userId) : undefined;
    const source = typeof body?.source === 'string' ? body.source.trim() : undefined;

    const result = await activateAgencyPairing(originUrl, companyId, userId, source);
    return NextResponse.json({
      success: true,
      code: result.code,
      companyId: result.companyId,
      userId: result.userId,
      source: result.source,
      target: result.target,
      updatedAt: result.updatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Error activando integración AgenciasNew' },
      { status: 400 }
    );
  }
}
