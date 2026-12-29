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

## Primer acceso tras la actualización

El formulario de acceso ya no registra cuentas. En instalaciones existentes, conserva los usuarios y cambia las contraseñas de demostración que se hubieran usado. Prueba una sesión autorizada antes de desplegar. Si hay cuentas y se perdió el acceso, utiliza el procedimiento de recuperación del administrador.

Para una base recién instalada y sin usuarios, un operador autorizado puede ejecutar `npm run admin:first` desde la raíz. Comprueba previamente la empresa y la base de destino. Inyecta en ese proceso las siguientes variables mediante un gestor de secretos.

- `FIRST_ADMIN_PROVIDER` admite `postgresql` o `sqlserver`.
- `FIRST_ADMIN_CONNECTION` debe apuntar expresamente a la base vacía mediante una URL de PostgreSQL o cadena de conexión compatible con mssql.
- `FIRST_ADMIN_EMAIL` es el correo del administrador responsable.
- `FIRST_ADMIN_PASSWORD` requiere al menos 12 caracteres y hasta 72 bytes, sin espacios en los extremos.

Retira las variables al terminar. La herramienta requiere el rol SUPERADMINISTRADOR activo y rechaza nuevas altas si ya hay usuarios. Para los siguientes usuarios utiliza Configuración y Usuarios.

### Prueba de acceso, informes y ayuda

Con Node.js 22.18 o superior, ejecuta `npm run build` y luego `npm run test:reports`. Usa una instancia local de PostgreSQL 13 o superior dedicada a pruebas. Define `KOREX_TEST_PG_PORT` con su puerto y, si corresponde, `KOREX_TEST_PG_PASSWORD` con la contraseña del usuario postgres. La prueba crea y elimina su propia base temporal, utiliza el puerto 3104 y busca Chromium en `/usr/bin/chromium` o en `CHROME_PATH`.

Verifica el alta inicial, el acceso, los saldos a dos fechas de corte, la consulta por código e identificador, las ayudas contextuales, las imágenes de las guías y el cierre de sesión.
