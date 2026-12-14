# Changelog — Korex_Contabilidad

Todos los cambios notables de **Korex_Contabilidad** se documentan en este archivo siguiendo SemVer 2.0.0 y los estándares del ecosistema **Korex-AI-Control-Center**.

## [1.0.1] - 2026-12-07 (Alineación con Korex-AI-Control-Center)

### Seguridad
- Desversionado `.env` del índice de Git (`git rm --cached .env`) y reforzado `.gitignore` manteniendo `!.env.example`.
- Implementado `src/lib/session-token.ts` con firma y verificación criptográfica HMAC-SHA256 compatible con Edge Runtime y Node.js.
- Endurecido `src/app/api/auth/login/route.ts`: cookie `auth_token` `httpOnly` firmada con `signSessionToken` y eliminación de fallback de contraseñas en texto plano / contingencias hardcodeadas.
- Endurecido `src/middleware.ts` para validar criptográficamente `auth_token` mediante `verifySessionToken`.

### Gobierno y Metodología
- Actualizado `.agents/AGENTS.md` con Sección 0 declarando alineación metodológica con `Korex-AI-Control-Center` y corrigiendo el puerto por defecto a `3003` (o `PORT` dinámico).
- Depurados 7 skills heredados de proyectos externos (`zeus-*`, `db-protection-security`, `db-separation-architecture`, `quotation-print-commissions`, `korex-analytics-design`).

### Pruebas y Documentación
- Implementado `scripts/test_multidb_runner.js` para habilitar `npm run test:multidb`.
- Añadido script `typecheck` (`tsc --noEmit`) en `package.json`.
- Creados `CHANGELOG.md` y `docs/README.md`.

## [1.0.0] - 2026-09-25

### Inicial
- Sistema de Contabilidad General para Colombia (Next.js 16, React 19, Prisma 7, PostgreSQL + SQL Server).
- 43 modelos Prisma, 43 procedimientos almacenados, 43 funciones PostgreSQL y 12 scripts T-SQL SQL Server.
- Módulos de PUC, Terceros, Comprobantes, Tesorería, CxC/CxP, Activos Fijos, Impuestos/Exógena DIAN, Diseñador de Reportes, Interfaces y Manual Operativo.
