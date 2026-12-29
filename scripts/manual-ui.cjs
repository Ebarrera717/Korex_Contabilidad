// Prueba aislada del componente. Solo se sirven los recursos locales del manual.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { lessons } = require('../src/data/manual/lessons.ts');
const puppeteer = require('puppeteer-core');
const esbuild = require('esbuild');

async function run() {
  const css = await require('postcss')([require('@tailwindcss/postcss')()]).process(
    fs.readFileSync('src/app/globals.css', 'utf8'),
    { from: 'src/app/globals.css' },
  );
  const bundle = esbuild.buildSync({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
      import {createRoot} from 'react-dom/client'
      import Manual from './src/app/dashboard/manual/page'
      createRoot(document.getElementById('root')).render(<Manual/>)
    `,
    },
    bundle: true,
    jsx: 'automatic',
    minify: true,
    write: false,
  }).outputFiles[0].text;
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: process.env.CT_ISOLATED_TEST === '1' ? ['--no-sandbox', '--disable-background-networking'] : [],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width: 1200, height: 900 });
    await page.setRequestInterception(true);
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (url.origin !== 'http://localhost:3003') return r.abort();
      if (url.pathname === '/')
        return r.respond({
          contentType: 'text/html',
          body: '<!doctype html><html lang="es"><body><main id="root"></main></body></html>',
        });
      if (/^\/manual\/[a-z-]+\.webp$/.test(url.pathname))
        return r.respond({ contentType: 'image/webp', body: fs.readFileSync('public' + url.pathname) });
      return r.abort();
    });
    await page.goto('http://localhost:3003/');
    await page.addStyleTag({ content: css.css });
    await page.addScriptTag({ content: bundle });
    await page.waitForSelector('article');
    let tested = 0;
    for (const [id, l] of Object.entries(lessons)) {
      await page.evaluate((id) => {
        location.hash = id;
      }, id);
      await page.waitForFunction(
        (title) => document.querySelector('article h2')?.textContent === title,
        {},
        l.title,
      );
      const result = await page.evaluate(async () => {
        const article = document.querySelector('article');
        const wait = () => new Promise(requestAnimationFrame);
        const figure = article.querySelector('figure');
        await figure.querySelector('img').decode();
        const toggle = figure.querySelector('[aria-pressed]');
        toggle.click();
        await wait();
        if (figure.querySelector('[title]')) throw Error('Marcas visibles');
        toggle.click();
        await wait();
        figure.querySelector('button').click();
        const dialog = figure.querySelector('dialog[open]');
        await dialog.querySelector('img').decode();
        if (!dialog.querySelector('[title]')) throw Error('Faltan marcas');
        dialog.querySelector('[aria-label="Cerrar captura"]').click();
        article.querySelectorAll('details summary').forEach((s) => s.click());
        article.querySelectorAll('input').forEach((c) => c.click());
        await wait();
        return [
          article.querySelector('progress').value,
          article.querySelectorAll('section details[open]').length,
          article.innerText,
        ];
      });
      assert.equal(result[0], l.steps.length + 1, id);
      assert.equal(result[1], l.faq.length, id);
      for (const text of [...l.example, ...l.faq.flat()]) assert(result[2].includes(text), id);
      tested++;
    }
    await page.setViewport({ width: 390, height: 844 });
    await page.type('input[type=search]', 'depreciacion mensual');
    await page.waitForSelector('a[href="#motor-depreciacion-mensual"]');
    await page.click('a[href="#motor-depreciacion-mensual"]');
    await page.waitForFunction(() => location.hash === '#motor-depreciacion-mensual');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(tested, 'guías verificadas en Chromium y búsqueda móvil correcta');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
