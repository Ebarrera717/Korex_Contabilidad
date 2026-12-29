import { verifyLicenseKey } from './license'
import { createHash } from 'node:crypto'
import { getPostgresPool } from './postgres'
import { isSQLServerMode, getSQLServerConnection } from './sqlserver'

class InvalidEntry extends Error {}
function check(value: unknown, message: string) {
  if (!value) throw new InvalidEntry(message)
}
type Query = (sql: string, ...args: any[]) => Promise<any[]>

const catalogs = {
  ACCOUNT_LIST: {
    table: 'Account',
    code: 'code',
    name: 'name',
    extra: 'nature,"requiresThirdParty","requiresCostCenter"',
    condition: '"allowsMovement"',
    max: 30,
  },
  THIRD_PARTY_LIST: {
    table: 'ThirdParty',
    code: '"documentNumber"',
    name: '"fullName"',
    extra: '"documentType","isCustomer","isSupplier","isEmployee"',
    condition: '',
    max: 50,
  },
  COST_CENTER_LIST: { table: 'CostCenter', code: 'code', name: 'name', extra: '"level"', condition: '', max: 30 },
  DOCUMENT_TYPE_LIST: {
    table: 'DocumentType',
    code: 'code',
    name: 'name',
    extra: 'prefix',
    condition: '"isAutomatic"',
    max: 20,
  },
  SALESPERSON_LIST: {
    table: 'Salesperson',
    code: 'code',
    name: 'name',
    extra: 'email',
    condition: '',
    max: 30,
  },
}
export function isAgencyCatalog(event: unknown): event is keyof typeof catalogs {
  return typeof event === 'string' && Object.prototype.hasOwnProperty.call(catalogs, event)
}
export async function receiveAgencyRequest(body: any) {
  const catalog = isAgencyCatalog(body.eventType)
  const ms = isSQLServerMode()
  const pool = ms ? await getSQLServerConnection() : null
  const pg = pool ? null : await getPostgresPool().connect()
  const tx = pool?.transaction()
  const run: Query = async (sql, ...args) => {
    let n = 0
    const query = sql
      .replace(/@db\./g, ms ? 'dbo.' : 'public.')
      .replace(/\?/g, () => (ms ? '@v' + ++n : '$' + ++n))
    if (pg) return (await pg.query(query, args)).rows
    const req = tx!.request()
    args.forEach((arg, i) => req.input('v' + (i + 1), arg))
    return (await req.query(query)).recordset || []
  }
  try {
    if (pg) await pg.query(catalog ? 'BEGIN READ ONLY' : 'BEGIN')
    else await tx!.begin(catalog ? 2 : 4)
    const [db] = await run(ms ? 'SELECT DB_NAME() AS db' : 'SELECT current_database() AS db')
    const target = (ms ? 'sqlserver/' : 'postgresql/') + db.db
    const { getAgencyPairingConfig } = await import('./agency-pairing')
    const pairing = await getAgencyPairingConfig()
    const expectedTarget = pairing?.target || process.env.KOREX_AGENCY_TARGET
    if (expectedTarget !== target) throw Error('Destino incorrecto')
    const [license] = await run(`SELECT "value" FROM @db."SystemParameter" WHERE code='LICENSE_KEY'`)
    const result = verifyLicenseKey(license?.value || '')
    if (
      !result.isValid ||
      !result.payload ||
      !(Date.parse(result.payload.expirationDate + 'T23:59:59.999Z') >= Date.now())
    )
      throw new InvalidEntry('Licencia de KOREX Contabilidad inactiva.')
    const { companyId, userId } = body
    const active = ms ? '1' : 'true'
    const valid = await run(
      `SELECT u.id FROM @db."User" u JOIN @db."Company" c ON c.id=u."companyId" WHERE c.id=? AND u.id=? AND u."isActive"=${active} AND c."isActive"=${active}`,
      companyId,
      userId,
    )
    check(valid.length === 1, 'Verifique el usuario contable y su empresa.')

    const response = catalog
      ? await listCatalog(run, ms, body)
      : { success: true, totalRows: 1, successRows: 1, failedRows: 0, receipt: await post(run, ms, body) }
    if (pg) await pg.query('COMMIT')
    else await tx!.commit()
    return response
  } catch (error) {
    if (pg) await pg.query('ROLLBACK')
    else await tx!.rollback()
    if (catalog && error instanceof InvalidEntry) return { success: false, error: error.message }
    if (error instanceof InvalidEntry)
      return { success: false, totalRows: 1, successRows: 0, failedRows: 1, errors: [{ error: error.message }] }
    throw error
  } finally {
    pg?.release()
    await pool?.close()
  }
}

async function post(q: Query, ms: boolean, body: any) {
  const { companyId, userId, source } = body
  const entry = body.entries[0]
  const { externalId, documentTypeCode, entryDate, lines } = entry
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([source, companyId, entry]))
    .digest('hex')
  // Serializar la reserva del consecutivo y las repeticiones entre instancias.
  await q(
    ms
      ? `DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource='KorexAgencyInvoice',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000;
 IF @r<0 THROW 51000,'Integración ocupada',1;`
      : `SELECT pg_advisory_xact_lock(16472628)`,
  )
  const active = ms ? '1' : 'true'
  const [known] = await q('SELECT journal,fingerprint FROM @db."AgencyReceipt" WHERE reference=?', externalId)
  if (known && known.fingerprint !== fingerprint) throw Error('La referencia ya tiene otro contenido')
  let journal = known?.journal
  if (!known) {
    if (body.eventType === 'INVOICE_STATUS') return { externalId, companyId, status: 'NOT_FOUND' }
    const [doc] = await q(
      `SELECT id FROM @db."DocumentType" WHERE code=? AND "isActive"=${active} AND "isAutomatic"=${active}`,
      documentTypeCode,
    )
    check(doc, 'Tipo de comprobante inválido o sin numeración automática.')
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(entryDate) && new Date(entryDate).toISOString().slice(0, 10) === entryDate,
      'Fecha inválida.',
    )
    const year = Number(entryDate.slice(0, 4))
    const periods = await q(
      `SELECT id FROM @db."FiscalPeriod" WHERE "year"=? AND "month"=? AND status='OPEN' ${ms ? '' : 'FOR SHARE'}`,
      year,
      Number(entryDate.slice(5, 7)),
    )
    check(periods.length === 1, 'El período contable no está abierto.')
    check(Array.isArray(lines) && lines.length >= 2, 'Faltan partidas.')
    const items = []
    let dr = 0,
      cr = 0
    for (const line of lines) {
      const { accountCode, thirdPartyDoc, costCenterCode, debit, credit } = line
      const cents = [debit, credit].map((v) => Math.round(v * 100))
      check(
        [debit, credit].every((v, i) => v >= 0 && Number.isSafeInteger(cents[i]) && v === cents[i] / 100) &&
          debit > 0 !== credit > 0,
        'Importe inválido.',
      )
      dr += cents[0]
      cr += cents[1]
      const [account] = await q(
        `SELECT id,"requiresCostCenter" FROM @db."Account" WHERE code=? AND "isActive"=${active} AND "allowsMovement"=${active}`,
        accountCode,
      )
      check(account, 'Revise la cuenta auxiliar ' + accountCode)
      const [party] = await q(
        `SELECT id FROM @db."ThirdParty" WHERE "documentNumber"=? AND "isActive"=${active}`,
        thirdPartyDoc,
      )
      check(party, 'Tercero inexistente o inactivo en ' + accountCode)
      const [center] = costCenterCode
        ? await q(`SELECT id FROM @db."CostCenter" WHERE code=? AND "isActive"=${active}`, costCenterCode)
        : []
      check(
        center || (!costCenterCode && !account.requiresCostCenter),
        'Revise el centro de costo en ' + accountCode,
      )
      items.push({ ...line, accountId: account.id, thirdPartyId: party.id, costCenterId: center?.id || null })
    }
    check(Number.isSafeInteger(dr) && dr === cr, 'El comprobante no cuadra.')
    const seq = await q(
      `SELECT "currentNumber","isActive" FROM @db."Consecutive" ${ms ? 'WITH (UPDLOCK,HOLDLOCK)' : ''} WHERE "documentTypeId"=? AND "fiscalYear"=? ${ms ? '' : 'FOR UPDATE'}`,
      doc.id,
      year,
    )
    check(
      !seq.length ||
        (seq.length === 1 && seq[0].isActive && seq[0].currentNumber > 0 && seq[0].currentNumber <= 999999),
      'Revise el consecutivo.',
    )
    const [saved] = await q(
      ms
        ? `DECLARE @id int; EXEC dbo.spComprobanteGuardar NULL,?,?,NULL,?,?,?,?,?,?,@id OUTPUT; SELECT @id AS journal`
        : 'CALL public."spComprobanteGuardar"(NULL,?,?,NULL,?::timestamp,?,?,?,?::jsonb,?,NULL)',
      companyId,
      doc.id,
      entryDate,
      items[0].thirdPartyId,
      entry.concept,
      externalId,
      JSON.stringify(items),
      userId,
    )
    journal = ms ? saved.journal : saved.p_created_id
    await q(
      ms ? 'EXEC dbo.spComprobanteContabilizar ?,?' : 'CALL public."spComprobanteContabilizar"(?,?)',
      journal,
      userId,
    )
    await q(
      'INSERT INTO @db."AgencyReceipt"(reference,fingerprint,journal) VALUES(?,?,?)',
      externalId,
      fingerprint,
      journal,
    )
  }
  // SQL Server guarda GETDATE() en datetime2 sin zona. El controlador interpreta ese tipo como UTC.
  const postedAt = ms
    ? 'DATEADD(minute,-DATEPART(TZOFFSET,SYSDATETIMEOFFSET()),j."postedAt")'
    : 'j."postedAt" AT TIME ZONE current_setting(\'TimeZone\')'
  const [row] = await q(
    `SELECT j.id,j."entryNumber",j.status,j."totalDebit",j."totalCredit",${postedAt} AS "postedAt",d.code FROM @db."JournalEntry" j JOIN @db."DocumentType" d ON d.id=j."documentTypeId" WHERE j.id=? AND j."companyId"=?`,
    journal,
    companyId,
  )
  if (
    !row ||
    row.code !== documentTypeCode ||
    !row.entryNumber ||
    (!known && row.status !== 'POSTED') ||
    (row.status === 'POSTED' && !row.postedAt)
  )
    throw Error('Sin asiento verificable')
  const expected = lines.reduce((sum: number, l: { debit: number }) => sum + Math.round(l.debit * 100), 0) / 100
  if (Number(row.totalDebit) !== expected || Number(row.totalCredit) !== expected)
    throw Error('Totales distintos de la factura')
  const numbers = await q(
    'SELECT id FROM @db."JournalEntry" WHERE "companyId"=? AND "entryNumber"=?',
    companyId,
    row.entryNumber,
  )
  if (numbers.length !== 1) throw Error('Número de comprobante ambiguo')
  return {
    id: String(row.id),
    externalId,
    companyId,
    documentTypeCode,
    status: row.status,
    number: row.entryNumber,
    totalDebit: Number(row.totalDebit),
    totalCredit: Number(row.totalCredit),
    postedAt: row.postedAt,
  }
}

async function listCatalog(q: Query, ms: boolean, body: any) {
  const event = body.eventType
  if (!isAgencyCatalog(event)) throw new InvalidEntry('Catálogo desconocido.')
  // Los identificadores SQL solo provienen de esta lista cerrada.
  const { table, code, name, extra, condition, max } = catalogs[event]
  const { companyId, search = '', after = '', codes } = body
  check(
    typeof search === 'string' && search.length <= 100 && typeof after === 'string' && after.length <= max,
    'Filtro de catálogo inválido.',
  )
  const active = ms ? '1' : 'true'
  const filters = [`"isActive"=${active}`]
  if (condition) filters.push(`${condition}=${active}`)
  const params: string[] = []
  if (codes !== undefined) {
    check(
      Array.isArray(codes) &&
        codes.length > 0 &&
        codes.length <= 100 &&
        codes.every((c: unknown) => typeof c === 'string' && c.length > 0 && c.length <= max),
      'Códigos de catálogo inválidos.',
    )
    filters.push(code + ' IN (' + codes.map(() => '?').join(',') + ')')
    params.push(...codes)
  } else {
    if (after) {
      filters.push(code + '>?')
      params.push(after)
    }
    if (search.trim()) {
      const term = '%' + search.trim().replace(/[!%_\[]/g, '!$&') + '%'
      const fields = [code, name]
      if (event === 'THIRD_PARTY_LIST') fields.push('"businessName"')
      if (event === 'DOCUMENT_TYPE_LIST') fields.push('prefix')
      filters.push('(' + fields.map((field) => `LOWER(${field}) LIKE LOWER(?) ESCAPE '!'`).join(' OR ') + ')')
      params.push(...fields.map(() => term))
    }
  }
  const rows = await q(
    `SELECT ${ms && !codes ? 'TOP (21)' : ''} ${code} AS code,${name} AS name,${extra}
 FROM @db."${table}" WHERE ${filters.join(' AND ')} ORDER BY ${code} ${!ms && !codes ? 'LIMIT 21' : ''}`,
    ...params,
  )
  const more = !codes && rows.length > 20
  const items = more ? rows.slice(0, 20) : rows
  if (event === 'THIRD_PARTY_LIST' && items.length > 0) {
    try {
      const docCodes = items.map((r: any) => String(r.code || '')).filter(Boolean)
      const ph = docCodes.map(() => '?').join(',')
      const subRows = await q(
        `SELECT tp."documentNumber" AS docCode,
                sub."subdivisionType" AS subType,
                sub."paymentDays" AS paymentDays,
                sp.code AS salespersonCode,
                sp.name AS salespersonName,
                acc.code AS accountCode
         FROM @db."ThirdPartySubdivision" sub
         INNER JOIN @db."ThirdParty" tp ON tp.id = sub."thirdPartyId"
         LEFT JOIN @db."Salesperson" sp ON sp.id = sub."salespersonId"
         LEFT JOIN @db."Account" acc ON acc.id = sub."accountId"
         WHERE sub."isActive" = ${ms ? '1' : 'true'} AND tp."documentNumber" IN (${ph})
         ORDER BY sub.id ASC`,
        ...docCodes,
      )
      const byDoc = new Map<string, any>()
      for (const s of subRows || []) {
        const key = String(s.docCode || '').trim().toUpperCase()
        const entry = byDoc.get(key) || {}
        const st = String(s.subType || '').trim().toUpperCase()
        if (st === 'CUSTOMER' && entry.paymentDays === undefined) {
          entry.paymentDays = Number(s.paymentDays) || 0
          entry.salespersonCode = s.salespersonCode || null
          entry.salespersonName = s.salespersonName || null
          entry.receivableAccount = s.accountCode || null
        } else if (st === 'SUPPLIER' && !entry.payableAccount) {
          entry.payableAccount = s.accountCode || null
        }
        byDoc.set(key, entry)
      }
      for (const it of items) {
        const extraInfo = byDoc.get(String(it.code || '').trim().toUpperCase())
        if (extraInfo) {
          it.paymentDays = extraInfo.paymentDays ?? 0
          it.salespersonCode = extraInfo.salespersonCode ?? null
          it.salespersonName = extraInfo.salespersonName ?? null
          it.receivableAccount = extraInfo.receivableAccount ?? null
          it.payableAccount = extraInfo.payableAccount ?? null
        }
      }
    } catch {
      // Ignore if ThirdPartySubdivision/Salesperson not present on legacy schema
    }
  }
  return {
    success: true,
    companyId,
    more,
    eventType: event,
    ...(event === 'ACCOUNT_LIST' ? { accounts: items } : { items }),
  }
}
