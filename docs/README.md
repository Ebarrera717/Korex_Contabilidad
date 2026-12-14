# Documentación Técnica — Korex_Contabilidad

## 1. Propósito
**Korex_Contabilidad** es el sistema de Contabilidad General para Colombia perteneciente al ecosistema **Korex** y alineado metodológicamente con **Korex-AI-Control-Center**.

## 2. Arquitectura Técnica
- **Frontend / Backend**: Next.js 16.1.6 (App Router, `output: "standalone"`), React 19, TypeScript 5 (`strict: true`), Tailwind CSS v4.
- **Puertos**: Puerto por defecto `3003` (configurable mediante `PORT` cuando es orquestado por `Korex-AI-Control-Center`).
- **Base de Datos Dual (Aislamiento Absoluto)**:
  - **PostgreSQL**: Prisma ORM (`@prisma/adapter-pg`) + `pg.Pool` + funciones/SPs en `SQL/Function/` y `SQL/Procedure/`.
  - **SQL Server**: Driver `mssql` (`src/lib/sqlserver.ts`) + scripts T-SQL en `SQL/SqlServer/` + `Proxy` bloqueante en `src/lib/prisma.ts` cuando `isSQLServerMode()` está activo.
- **Seguridad**:
  - Cifrado de credenciales de conexión AES-256-CBC (`ENC(...)` en `src/lib/security.ts`).
  - Sesiones firmadas con HMAC-SHA256 (`src/lib/session-token.ts`) y verificadas en `src/middleware.ts`.
  - Licenciamiento HMAC-SHA256 (`KOR1.` en `src/lib/license.ts`).
  - Trazabilidad transversal (`spTraceabilityLog` en `src/lib/traceability.ts`).

## 3. Comandos de Validación
- `npm run typecheck`: Verificación de tipos TypeScript (`tsc --noEmit`).
- `npm run lint`: Análisis estático ESLint.
- `npm run test:full`: Suite integral de capas (`scripts/validate_full_suite.js`).
- `npm run test:multidb`: Validación de paridad estructural PostgreSQL + SQL Server (`scripts/test_multidb_runner.js`).
- `ValidarKorex.bat`: Validación rápida mediante `scripts/korex_validator.js`.
