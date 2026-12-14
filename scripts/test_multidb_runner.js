const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function runStep(label, command, cwd) {
  console.log(`\n[MULTIDB-RUNNER] >>> ${label}`);
  execSync(command, { cwd, stdio: 'inherit' });
}

function main() {
  const rootDir = path.join(__dirname, '..');
  let exitCode = 0;

  try {
    // 1. Validar suite integral de capas Korex_Contabilidad
    runStep('1. Suite Integral (validate_full_suite.js)', 'node scripts/validate_full_suite.js', rootDir);

    // 2. Validar paridad estructural multibase con KorexValidator
    runStep('2. KorexValidator (PostgreSQL + SQL Server)', 'node scripts/korex_validator.js --engine=all --phase=multidb', rootDir);

    // 3. Verificar presencia de scripts DDL T-SQL (SQL/SqlServer) y PostgreSQL (SQL/Procedure, SQL/Function)
    const sqlServerDir = path.join(rootDir, 'SQL', 'SqlServer');
    const sqlServerFiles = fs.existsSync(sqlServerDir)
      ? fs.readdirSync(sqlServerDir).filter((f) => f.endsWith('.sql'))
      : [];

    const pgProcDir = path.join(rootDir, 'SQL', 'Procedure');
    const pgFuncDir = path.join(rootDir, 'SQL', 'Function');
    const pgProcs = fs.existsSync(pgProcDir) ? fs.readdirSync(pgProcDir).filter((f) => f.endsWith('.sql')) : [];
    const pgFuncs = fs.existsSync(pgFuncDir) ? fs.readdirSync(pgFuncDir).filter((f) => f.endsWith('.sql')) : [];

    console.log('\n[MULTIDB-RUNNER] Resumen de objetos SQL:');
    console.log(`  - PostgreSQL Procedures : ${pgProcs.length}`);
    console.log(`  - PostgreSQL Functions  : ${pgFuncs.length}`);
    console.log(`  - SQL Server Scripts    : ${sqlServerFiles.length}`);

    if (sqlServerFiles.length < 12 || pgProcs.length < 40 || pgFuncs.length < 40) {
      console.error('[MULTIDB-RUNNER] ❌ Faltan objetos SQL requeridos para paridad multibase.');
      exitCode = 1;
    }

    // 4. Verificar reporte generado por KorexValidator
    const reportPath = path.join(rootDir, 'korex_validation_report.json');
    if (fs.existsSync(reportPath)) {
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      const failedItems = (report.items || []).filter((i) => String(i.status || '').includes('❌'));
      if (failedItems.length > 0) {
        console.error(`[MULTIDB-RUNNER] ❌ KorexValidator reportó ${failedItems.length} fallo(s).`);
        exitCode = 1;
      } else {
        console.log('[MULTIDB-RUNNER] ✅ KorexValidator: 0 fallos reportados.');
      }
    }
  } catch (err) {
    console.error('[MULTIDB-RUNNER] ❌ Error ejecutando validación multibase:', err.message);
    exitCode = 1;
  }

  process.exit(exitCode);
}

main();
