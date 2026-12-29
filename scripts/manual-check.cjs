const fs = require('node:fs');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { MANUAL_MODULES } = require('../src/data/manual/modules.ts');
const { lessons } = require('../src/data/manual/lessons.ts');
const { screens } = require('../src/data/manual/screens.ts');

function checkImpact(files) {
  const changed = files.filter(
    (path) =>
      /^(src\/|SQL\/|prisma\/|deploy\/|public\/)|\.(sql|bat|ps1)$/i.test(path) &&
      !/^(src\/data\/manual\/|public\/manual\/)/.test(path),
  );
  if (changed.length)
    assert(
      files.some((path) => /^(src\/data\/manual\/.*\.ts|public\/manual\/.*\.webp)$/.test(path)),
      'Actualiza las guías con $manual-updater para los cambios en ' + changed.join(', '),
    );
}

function validate() {
  const ids = MANUAL_MODULES.flatMap((m) => m.submodules.map((s) => s.id));
  assert(ids.length && MANUAL_MODULES.every((m) => m.title.trim() && m.submodules.length));
  assert.equal(new Set(MANUAL_MODULES.map((m) => m.id)).size, MANUAL_MODULES.length);
  assert.deepEqual([...ids].sort(), Object.keys(lessons).sort(), 'Guías ausentes, duplicadas o sin módulo');
  const routes = fs
    .readdirSync('src/app/dashboard', { recursive: true })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => /(^|\/)page\.tsx$/.test(f) && f !== 'manual/page.tsx')
    .map((f) => f.replace(/\/?page\.tsx$/, '') || 'home');
  assert.deepEqual(Object.keys(screens).sort(), routes.sort(), 'Falta ayuda contextual o hay una ruta obsoleta');
  for (const [route, s] of Object.entries(screens)) {
    assert.equal(lessons[s.guide]?.screen, route, 'Enlace incorrecto en ' + route);
    assert(
      s.marks.length && s.marks.every(([x, y, label]) => [x, y].every((n) => n > 0 && n < 100) && label.trim()),
      route,
    );
    const img = fs.readFileSync('public/manual/' + route.replaceAll('/', '-') + '.webp');
    assert.equal(img.toString('ascii', 8, 12), 'WEBP', route);
  }
  for (const id of ids) {
    const l = lessons[id];
    assert(/^[a-z0-9-]+$/.test(id) && screens[l.screen] && l.title.trim(), id);
    assert(
      l.steps.length >= 2 && l.example.length === 2 && l.faq.length && l.faq.every((pair) => pair.length === 2),
      id,
    );
    assert(
      [...l.steps, ...l.example, ...l.faq.flat()].every((x) => typeof x === 'string' && x.trim()),
      id,
    );
  }
  console.log(MANUAL_MODULES.length, 'módulos,', ids.length, 'guías y', routes.length, 'pantallas verificadas');
}
if (require.main === module) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
  checkImpact([
    ...git('diff', '--name-only', '--no-renames', '-z', process.argv[2] || 'HEAD', '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z'),
  ]);
  validate();
}
module.exports = { checkImpact, validate };
