import { createHmac, timingSafeEqual } from 'node:crypto'
import { receiveAgencyRequest, isAgencyCatalog } from '../../../../../lib/agency-invoice'
import { getAgencyPairingConfig } from '../../../../../lib/agency-pairing'

export async function POST(request: Request) {
  const pairing = await getAgencyPairingConfig()
  if (!pairing || !pairing.enabled || !pairing.secret) {
    return Response.json({ error: 'Integración deshabilitada' }, { status: 503 })
  }
  const raw = await request.text()
  const signature = request.headers.get('x-korex-signature') || ''
  if (
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(Buffer.from(signature, 'hex'), createHmac('sha256', pairing.secret).update(raw).digest())
  )
    return Response.json({ error: 'Firma inválida' }, { status: 401 })
  try {
    const body = JSON.parse(raw)
    if (
      body.version !== 1 ||
      body.endpointCode !== 'AGENCIASNEW' ||
      body.source !== pairing.source ||
      !body.source ||
      body.companyId !== pairing.companyId ||
      body.userId !== pairing.userId ||
      !Number.isSafeInteger(body.companyId) ||
      body.companyId <= 0
    )
      return Response.json({ error: 'Origen, usuario o empresa no autorizado' }, { status: 403 })
    if (isAgencyCatalog(body.eventType)) {
      if (body.entries !== undefined || body.autoPost !== undefined)
        return Response.json({ error: 'Consulta inválida' }, { status: 400 })
      return Response.json(await receiveAgencyRequest(body), { headers: { 'Cache-Control': 'private, no-store' } })
    }
    if (
      !['INVOICE', 'INVOICE_STATUS'].includes(body.eventType) ||
      body.entries?.length !== 1 ||
      body.autoPost !== true ||
      !/^AG-[a-f0-9]{32}$/.test(body.entries[0].externalId) ||
      body.entries[0].externalId !== request.headers.get('Idempotency-Key')
    )
      return Response.json({ error: 'Origen, usuario o referencia no autorizado' }, { status: 403 })
    return Response.json(await receiveAgencyRequest(body))
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    console.error('Contabilización AgenciasNew:', detail)
    return Response.json(
      { error: detail ? detail.slice(0, 450) : 'Consulte el estado por referencia' },
      { status: 503 },
    )
  }
}
