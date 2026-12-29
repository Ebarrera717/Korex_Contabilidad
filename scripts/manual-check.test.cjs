const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkImpact, validate } = require('./manual-check.cjs');
const { lessons } = require('../src/data/manual/lessons.ts');
const { screens } = require('../src/data/manual/screens.ts');

test('un cambio de operación exige revisar el manual en la misma entrega', () => {
  for (const file of [
    'src/app/api/demo/route.ts',
    'SQL/Procedure/demo.sql',
    'src/components/Demo.tsx',
    'deploy/setup.js',
  ]) {
    assert.throws(() => checkImpact([file, 'docs/README.md']), /manual-updater/);
    checkImpact([file, 'src/data/manual/lessons.ts']);
  }
});

test('rechaza ejemplos, pasos y preguntas incompletos', () => {
  const original = lessons.tablero;
  try {
    for (const change of [{ example: ['Sin resultado'] }, { steps: [] }, { faq: [['¿Qué hago?', ' ']] }]) {
      lessons.tablero = { ...original, ...change };
      assert.throws(validate, /tablero/);
    }
  } finally {
    lessons.tablero = original;
  }
});

test('rechaza enlaces contextuales a otra pantalla', () => {
  const original = screens.home.guide;
  try {
    screens.home.guide = screens.puc.guide;
    assert.throws(validate, /Enlace incorrecto/);
  } finally {
    screens.home.guide = original;
  }
});

test('rechaza identificadores de guía sin módulo', () => {
  lessons.huerfana = lessons.tablero;
  try {
    assert.throws(validate, /sin módulo/);
  } finally {
    delete lessons.huerfana;
  }
});
