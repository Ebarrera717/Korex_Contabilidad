// Only newly created, isolated QA databases. Run from KOREX Contabilidad.
const fs = require('fs'),
  path = require('path'),
  ts = require('typescript'),
  crypto = require('crypto')
const childEnv = { ...process.env }
const root = process.cwd()
const Module = require('module'),
  resolve = Module._resolveFilename
Module._resolveFilename = function (file, ...args) {
  return resolve.call(this, file.startsWith('@/') ? path.join(root, 'src', file.slice(2)) : file, ...args)
}
require.extensions['.ts'] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText,
    f,
  )
Object.assign(process.env, require('../../AgenciasNew/node_modules/dotenv').parse(fs.readFileSync('.env')))
const source = require('../../AgenciasNew/node_modules/dotenv').parse(fs.readFileSync('../AgenciasNew/.env'))
process.env.DATABASE_URL_POSTGRES =
  process.env.QA_ACCOUNTING_PG_URL ||
  require('../../AgenciasNew/src/lib/security').decryptUrlPasswords(source.DATABASE_URL_POSTGRES)
const pg = require('../src/lib/postgres'),
  sql = require('../src/lib/sqlserver')
const read = (f) => fs.readFileSync(path.join(root, 'SQL', f + '.sql'), 'utf8')
async function init(ms, name) {
  if (!/^korex_acct_qa_[a-f0-9]{10}$/.test(name)) throw Error('Nombre QA inválido')
  process.env.DATABASE_PROVIDER = ms ? 'sqlserver' : 'postgresql'
  if (!process.env.QA_ACCOUNTING_REUSE) {
    const admin = ms
      ? await sql.getSQLServerConnection('master')
      : new (require('pg').Pool)({ connectionString: pg.getPostgresUrl() })
    try {
      await admin.query('CREATE DATABASE ' + name)
    } finally {
      await (ms ? admin.close() : admin.end())
    }
  }
  if (ms)
    process.env.DATABASE_URL_SQLSERVER =
      process.env.DATABASE_URL_SQLSERVER.replace(/;database=[^;]*/gi, '') + ';database=' + name
  else {
    const url = new URL(process.env.DATABASE_URL_POSTGRES)
    url.pathname = '/' + name
    process.env.DATABASE_URL_POSTGRES = url.href
  }
  const db = ms ? await sql.getSQLServerConnection() : pg.getPostgresPool()
  const q = async (s) => {
    const r = await db.query(s)
    return ms ? r.recordset : r.rows
  }
  const [actual] = await q(ms ? 'SELECT DB_NAME() AS db' : 'SELECT current_database() AS db')
  if (actual.db !== name) throw Error('Destino incorrecto')
  console.log('QA', name)
  if (process.env.QA_ACCOUNTING_REUSE) return { db, q }
  const ddl = ms
    ? ['SqlServer/01_Accounting_Masters_Tables', 'SqlServer/04_Accounting_Core_SPs', 'SqlServer/13_AgencyReceipt']
    : [
        'Table/01_Accounting_Masters_Tables',
        'Procedure/spComprobanteGuardar',
        'Procedure/spComprobanteContabilizar',
        'Table/07_AgencyReceipt',
      ]
  for (const f of ddl) for (const batch of read(f).split(/^GO\s*$/gim)) if (batch.trim()) await q(batch)
  const date = new Date().toISOString().slice(0, 10)
  await q(`INSERT INTO "Company"(code,"businessName","documentNumber") VALUES ('QA','QA','001');
 INSERT INTO "Role"(name) VALUES ('QA');
 INSERT INTO "User"(name,email,"passwordHash","roleId","companyId") VALUES ('QA','qa@example.invalid','disabled',1,1);
 INSERT INTO "DocumentType"(code,name,prefix) VALUES ('FV','Factura','FV');
 INSERT INTO "Account"(code,name,"level",nature,"allowsMovement") VALUES ('1305','Clientes',4,'DEBIT',${ms ? 1 : 'true'}),('4100','Ventas',4,'CREDIT',${ms ? 1 : 'true'}),('2408','IVA',4,'CREDIT',${ms ? 1 : 'true'});
 INSERT INTO "ThirdParty"("documentNumber","fullName") VALUES ('QA01','Prueba');
 INSERT INTO "CostCenter"(code,name) VALUES ('QA','QA');
 INSERT INTO "FiscalPeriod"("year","month","startDate","endDate") VALUES (${date.slice(0, 4)},${Number(date.slice(5, 7))},'${date.slice(0, 7)}-01','${date.slice(0, 4)}-12-31');`)
  return { db, q }
}
async function main() {
  if (!['postgresql', 'sqlserver'].includes(process.argv[2])) throw Error('Especifique postgresql o sqlserver')
  const catalog = process.argv.includes('--catalog')
  const ms = process.argv[2] === 'sqlserver'
  const qa = process.env[ms ? 'QA_SQLSERVER_DB' : 'QA_POSTGRES_DB']
  if (!qa || !/(^|_)(test|qa|pruebas)(_|$)/i.test(qa)) throw Error('Seleccione una base de origen de pruebas')
  process.chdir(fs.mkdtempSync(path.join(require('os').tmpdir(), 'korex-acct-')))
  const name = process.env.QA_ACCOUNTING_REUSE || 'korex_acct_qa_' + crypto.randomBytes(5).toString('hex')
  const { q, db } = await init(ms, name)
  const prefix = 'QAP' + crypto.randomBytes(4).toString('hex')
  const fixture = Array.from({ length: 24 }, (_, i) => prefix + String(i + 1).padStart(2, '0'))
  try {
    const engine = process.env.DATABASE_PROVIDER
    const sourceDb = process.env[ms ? 'QA_SQLSERVER_DB' : 'QA_POSTGRES_DB']
    const key = crypto.randomBytes(32).toString('hex')
    Object.assign(process.env, {
      KOREX_AGENCY_TARGET: engine + '/' + name,
      KOREX_AGENCY_SOURCE: engine + '/' + sourceDb,
      KOREX_AGENCY_COMPANY_ID: '1',
      KOREX_AGENCY_USER_ID: '1',
      KOREX_WEBHOOK_SECRET: key,
    })
    process.env.LICENSE_SECRET = crypto.randomBytes(32).toString('hex')
    const { generateLicenseKey } = require('../src/lib/license')
    const temporary = generateLicenseKey('QA', '001', new Date(Date.now() + 86400000).toISOString().slice(0, 10))
    if (!/^KOR1\.[\w-]+\.[a-f0-9]+$/.test(temporary)) throw Error('Licencia temporal inválida')
    await q(
      `DELETE FROM "SystemParameter" WHERE code='LICENSE_KEY' AND name='QA temporary'; INSERT INTO "SystemParameter"(code,name,"value") VALUES ('LICENSE_KEY','QA temporary','${temporary}')`,
    )
    const { POST } = require('../src/app/api/interfaces/external/agency/route')
    const assert = require('node:assert/strict')
    const { middleware } = require('../src/middleware')
    const { NextRequest } = require('next/server')
    const route = 'http://127.0.0.1/api/interfaces/external/agency'
    assert.equal(
      (await middleware(new NextRequest(route, { method: 'POST' }))).headers.get('x-middleware-next'),
      '1',
    )
    assert.equal((await middleware(new NextRequest(route))).status, 401)
    assert.equal((await POST(new Request(route, { method: 'POST', body: '{}' }))).status, 401)
    const count = async () => Number((await q('SELECT COUNT(*) AS n FROM "JournalEntry"'))[0].n)
    const before = await count()
    if (catalog) {
      const flag = (val) => (ms ? Number(val) : val)
      const values = fixture.map(
        (code, i) =>
          `('${code}','${prefix} Auxiliar ${i + 1}',4,'DEBIT',${flag(i !== 22)},${flag(i !== 23)},${flag(i === 0)},${flag(i === 0)})`,
      )
      await q(
        `INSERT INTO "Account"(code,name,"level",nature,"allowsMovement","isActive","requiresCostCenter","requiresThirdParty") VALUES ${values.join(',')}`,
      )
    }
    if (catalog) {
      const flag = (value) => (ms ? Number(value) : value)
      const rows = (make) => fixture.map((code, i) => make(code, i, flag(i < 23))).join(',')
      await q(
        `INSERT INTO "ThirdParty"("documentNumber","fullName","businessName","isActive") VALUES ${rows((code, i, active) => `('${code}','${prefix} Persona ${i + 1}','${prefix} Turismo ${i + 1}',${active})`)}`,
      )
      await q(
        `INSERT INTO "CostCenter"(code,name,"level","isActive") VALUES ${rows((code, i, active) => `('${code}','${prefix} Oficina ${i + 1}',1,${active})`)}`,
      )
      await q(
        `INSERT INTO "DocumentType"(code,name,prefix,"isAutomatic","isActive") VALUES ${rows((code, i, active) => `('${code}','${prefix} Venta ${i + 1}','${code.slice(-10)}',${flag(i !== 22)},${active})`)}`,
      )
    }
    const seen = new Map()
    const server = require('http').createServer(async (req, res) => {
      try {
        const chunks = []
        for await (const part of req) chunks.push(part)
        const raw = Buffer.concat(chunks).toString()
        assert.equal(req.url, '/api/interfaces/external/agency')
        const request = () =>
          new Request('http://127.0.0.1' + req.url, { method: 'POST', headers: req.headers, body: raw })
        const payload = JSON.parse(raw)
        if (
          ['ACCOUNT_LIST', 'THIRD_PARTY_LIST', 'COST_CENTER_LIST', 'DOCUMENT_TYPE_LIST'].includes(
            payload.eventType,
          )
        ) {
          const result = await POST(request())
          res.writeHead(result.status, { 'content-type': 'application/json' })
          res.end(await result.text())
          return
        }
        assert.equal(catalog, false, 'El ensayo de catálogo no acepta comprobantes')
        if (!seen.size && payload.entries[0].lines.some((l) => l.accountCode === '99999')) {
          const attempt = async (change) => {
            const body = JSON.parse(raw)
            const entry = body.entries[0]
            entry.externalId = 'AG-' + crypto.randomBytes(16).toString('hex')
            for (const l of entry.lines) if (l.accountCode === '99999') l.accountCode = '2408'
            change(body, entry)
            const text = JSON.stringify(body)
            return POST(
              new Request(route, {
                method: 'POST',
                body: text,
                headers: {
                  'Idempotency-Key': entry.externalId,
                  'x-korex-signature': crypto.createHmac('sha256', key).update(text).digest('hex'),
                },
              }),
            )
          }
          assert.equal((await attempt((b) => (b.source = 'wrong'))).status, 403)
          assert.equal((await attempt((b) => (b.companyId = 2))).status, 403)
          for (const change of [
            (_, e) => (e.lines[0].thirdPartyDoc = 'unknown'),
            (_, e) => (e.lines[0].costCenterCode = 'unknown'),
            (_, e) => (e.lines[0].debit += 0.01),
            (_, e) => (e.entryDate = '2001-01-01'),
          ]) {
            const r = await (await attempt(change)).json()
            assert.equal(r.failedRows, 1)
          }
          assert.equal(await count(), before)
        }
        const responses = await Promise.all([POST(request()), POST(request())])
        const result = responses[0]
        const duplicate = await responses[1].json()
        const text = await result.text()
        const a = JSON.parse(text)
        console.log('Receptor', result.status, a.receipt?.number, a.receipt?.status, a.errors?.[0]?.error)
        if (a.receipt?.status === 'POSTED') {
          const receipt = a.receipt
          assert.equal(duplicate.receipt.id, receipt.id)
          const rows = await q(
            `SELECT j."entryNumber",j.status,j."totalDebit",j."totalCredit",COUNT(i.id) AS n FROM "JournalEntry" j JOIN "JournalEntryItem" i ON i."journalEntryId"=j.id WHERE j.id=${Number(receipt.id)} GROUP BY j."entryNumber",j.status,j."totalDebit",j."totalCredit"`,
          )
          assert.equal(rows.length, 1)
          assert.equal(rows[0].status, 'POSTED')
          assert.equal(rows[0].entryNumber, receipt.number)
          assert.equal(Number(rows[0].totalDebit), Number(rows[0].totalCredit))
          assert.equal(Number(rows[0].n), JSON.parse(raw).entries[0].lines.length)
          const repeat = await (await POST(request())).json()
          assert.equal(repeat.receipt.id, receipt.id)
          seen.set(receipt.externalId, receipt.number)
          if (receipt.totalDebit === 400000 && JSON.parse(raw).eventType === 'INVOICE') {
            res.destroy()
            return
          }
        }
        res.writeHead(result.status, { 'content-type': 'application/json' })
        res.end(text)
      } catch (e) {
        console.error(e.message)
        res.destroy()
        process.exitCode = 1
      }
    })
    try {
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
      const child = require('child_process').spawn(
        process.execPath,
        ['scripts/test-booking-invoices.cjs', '--accounting', '--real-korex', ...(catalog ? ['--catalog'] : [])],
        {
          cwd: path.resolve(root, '../AgenciasNew'),
          stdio: 'inherit',
          env: {
            ...childEnv,
            ...source,
            QA_ACCOUNT_PREFIX: prefix,
            QA_ENGINE: engine,
            QA_KEY: key,
            QA_PORT: String(server.address().port),
          },
        },
      )
      const code = await new Promise((resolve) => child.on('exit', resolve))
      assert.equal(code, 0)
      if (catalog) {
        assert.equal(await count(), before)
        console.log(engine, 'Plan de cuentas OK. Sin nuevos asientos.')
        return
      }
      assert.equal(await count(), before + 2)
      assert.equal(seen.size, 2)
      assert.equal(new Set(seen.values()).size, 2)
    } finally {
      server.close()
    }
  } finally {
    if (catalog) {
      const ids = fixture.map((c) => "'" + c + "'").join(',')
      await q(`DELETE FROM "DocumentType" WHERE code IN (${ids}) AND name LIKE '${prefix} Venta %'`)
      await q(`DELETE FROM "CostCenter" WHERE code IN (${ids}) AND name LIKE '${prefix} Oficina %'`)
      await q(
        `DELETE FROM "ThirdParty" WHERE "documentNumber" IN (${ids}) AND "fullName" LIKE '${prefix} Persona %'`,
      )
    }
    if (catalog)
      await q(
        `DELETE FROM "Account" WHERE code IN (${fixture.map((c) => "'" + c + "'").join(',')}) AND name LIKE '${prefix} Auxiliar %'`,
      )
    await q(`DELETE FROM "SystemParameter" WHERE code='LICENSE_KEY' AND name='QA temporary'`)
    await (ms ? db.close() : db.end())
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
