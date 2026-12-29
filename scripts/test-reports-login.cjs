const { screens } = require(process.cwd() + '/src/data/manual/screens.ts'),
  { lessons } = require(process.cwd() + '/src/data/manual/lessons.ts');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const { Client } = require('pg');
const { provision } = require('./first-admin.cjs');
const random = () => require('node:crypto').randomBytes(24).toString('hex');
async function run() {
  const port = Number(process.env.KOREX_TEST_PG_PORT);
  assert(
    Number.isInteger(port) && port > 0 && port <= 65535,
    'Defina KOREX_TEST_PG_PORT para PostgreSQL local de pruebas',
  );
  const url = new URL('postgresql://postgres@127.0.0.1:' + port + '/postgres');
  url.password = process.env.KOREX_TEST_PG_PASSWORD || '';
  const admin = new Client({ connectionString: url.href });
  const name = 'ct_qa_' + random().slice(0, 16);
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ct-reports-'));
  let child,
    created = false;
  try {
    await admin.connect();
    await admin.query('CREATE DATABASE ' + name);
    created = true;
    url.pathname = '/' + name;
    const connection = url.href;
    const db = new Client({ connectionString: connection });
    const email = 'qa@example.invalid',
      pw = random();
    const base = 'http://127.0.0.1:3104';
    await db.connect();
    try {
      await db.query(fs.readFileSync('deploy/Actualizador.sql', 'utf8'));
      fs.cpSync('.next/standalone', tmp, { recursive: true, filter: (s) => !path.basename(s).startsWith('.env') });
      for (const folder of ['public', '.next/static'])
        fs.cpSync(folder, path.join(tmp, folder), { recursive: true });
      child = require('node:child_process').spawn(process.execPath, ['server.js'], {
        cwd: tmp,
        stdio: 'ignore',
        env: {
          PATH: process.env.PATH,
          HOME: tmp,
          HOSTNAME: '127.0.0.1',
          PORT: '3104',
          DATABASE_URL: connection,
          DATABASE_URL_POSTGRES: connection,
          DATABASE_PROVIDER: 'postgresql',
          APP_SECRET: random(),
          LICENSE_SECRET: random(),
        },
      });
      for (let i = 0; i < 60; i++) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        assert.equal(child.exitCode, null, 'No se pudo iniciar el servidor de prueba');
        if (
          await fetch(base + '/login')
            .then((r) => r.ok)
            .catch(() => false)
        )
          break;
      }
      const denied = await fetch(base + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pw }),
      });
      assert.equal(denied.status, 401);
      assert.equal((await db.query('SELECT * FROM "User"')).rowCount, 0);
      const opts = { provider: 'postgresql', connection, email, password: pw };
      assert.equal(await provision(opts), true);
      assert.equal(await provision({ ...opts, email: 'second@example.invalid' }), false);
      console.log('OK primer administrador');
      await db.query(fs.readFileSync('scripts/reports-fixture.sql', 'utf8'));
    } finally {
      await db.end();
    }
    const b = await require('puppeteer-core').launch({
      executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
      args: process.env.CT_ISOLATED_TEST === '1' ? ['--no-sandbox', '--disable-background-networking'] : [],
      defaultViewport: { width: 1440, height: 900 },
    });
    try {
      const p = await b.newPage();
      p.setDefaultTimeout(30000);
      p.on('response', (r) => {
        if (r.status() >= 400) console.log('http', r.status(), new URL(r.url()).pathname);
      });
      p.on('pageerror', (e) => console.log('page', e.message.slice(0, 85)));
      p.on('dialog', (d) => d.dismiss());
      await p.goto(base + '/dashboard/manual', { waitUntil: 'networkidle2' });
      assert(p.url().startsWith(base + '/login'));
      assert(await p.evaluate(() => [...document.querySelectorAll('input')].every((i) => !i.value)));
      assert(!(await p.evaluate(() => document.body.innerText.includes('Credenciales de Demostración'))));
      console.log('OK campos vacíos');
      await p.type('input[type=email]', email);
      await p.type('input[type=password]', pw);
      await Promise.all([
        p
          .waitForResponse((r) => r.url().endsWith('/api/auth/login'))
          .then((r) => console.log('login', r.status())),
        p.click('button[type=submit]'),
      ]);
      await p.waitForSelector('article h2');
      console.log('manual', p.url());
      for (const [key, s] of Object.entries(screens)) {
        const route = '/dashboard' + (key === 'home' ? '' : '/' + key);
        await p.click('aside a[href="' + route + '"]');
        const selector = 'header a[href="/dashboard/manual#' + s.guide + '"]';
        await p.waitForSelector(selector);
        assert.equal(new URL(p.url()).pathname, route);
        if (key === 'reports') {
          await p.waitForFunction(() => document.querySelector('main').innerText.includes('150,00'));
          const summary = await p.evaluate(
            async () => (await (await fetch('/api/reports/balance-sheet?cutoffDate=2026-12-30')).json()).summary,
          );
          assert.equal(summary.totalActivo, 120);
          assert.equal(summary.totalPasivo, 120);
          console.log('OK cortes 120 y 150');
        }
        if (key === 'reports/books') {
          await p.waitForFunction(() => document.body.innerText.includes('Indica una cuenta'));
          await p.type('input[aria-label="Código de cuenta PUC"]', '110505');
          await p.evaluate(() =>
            [...document.querySelectorAll('button')].find((x) => x.innerText.includes('Consultar Libro')).click(),
          );
          await p.waitForFunction(() => document.querySelector('tbody')?.innerText.includes('PR-2'));
          const lines = await p.$eval('tbody', (e) => e.innerText);
          for (const part of ['PR-1', 'PR-2', '110505', '120,00', '150,00']) assert(lines.includes(part), part);
          assert(!/PR-[0345]/.test(lines));
          const byId = await p.evaluate(
            async () =>
              (
                await (
                  await fetch('/api/reports/auxiliary-book?accountId=25&startDate=2026-01-01&endDate=2026-12-31')
                ).json()
              ).data,
          );
          assert.equal(byId.length, 2);
          console.log('OK auxiliar por código e ID');
        }
        const pop = new Promise((ok) => p.once('popup', ok));
        await p.click(selector);
        const q = await pop;
        await q.waitForFunction(
          (t) => document.querySelector('article h2')?.textContent === t,
          {},
          lessons[s.guide].title,
        );
        await q.evaluate(() => document.querySelector('figure img').decode());
        await q.close();
        assert.equal(new URL(p.url()).pathname, route);
        console.log('OK', key);
      }
      await p.click('aside a[href="/dashboard/manual"]');
      await p.waitForSelector('article h2');
      for (const [id, l] of Object.entries(lessons)) {
        await p.evaluate((id) => {
          location.hash = id;
        }, id);
        await p.waitForFunction((t) => document.querySelector('article h2')?.textContent === t, {}, l.title);
        await p.evaluate(() => document.querySelector('figure img').decode());
      }
      console.log('guides', Object.keys(lessons).length);
      await p.click('button[title="Cerrar sesión"]');
      await p.waitForFunction(() => location.pathname === '/login');
      await p.goto(base + '/dashboard/manual');
      console.log('logout', new URL(p.url()).pathname);
      assert.equal(new URL(p.url()).pathname, '/login');
    } finally {
      await b.close();
    }
  } finally {
    child?.kill('SIGTERM');
    try {
      if (created) await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)');
    } finally {
      await admin.end();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 160), e.stack.split('\n').slice(-2));
  process.exitCode = 1;
});
