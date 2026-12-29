---
name: manual-updater
description: Mantén el manual interactivo de Korex Contabilidad. Usa esta skill para auditar o documentar altas, cambios y retiros de pantallas, operaciones contables, permisos, informes, integraciones, parámetros, procedimientos y despliegues.
---

# Manual operativo de Contabilidad

## Delimitar la entrega

Trabaja exclusivamente en este repositorio. Examina el estado de Git, los cambios preparados y sin preparar, los archivos nuevos y, si corresponde, la diferencia con la base de la entrega. Identifica qué tarea cambia, a quién afecta, qué permiso requiere y qué operación permite verificarla. En auditorías de solo lectura informa de diferencias sin editar.

## Documentar en la misma entrega

1. Localiza cada tema en `src/data/manual/modules.ts`. Conserva su identificador estable para mantener los enlaces. Para temas nuevos registra un identificador único en minúsculas con guiones, título, descripción y reglas aplicables. Reserva los detalles de implementación para la referencia técnica.
2. En `src/data/manual/lessons.ts` usa el mismo identificador. Define `screen` con la ruta relativa al tablero, `title`, al menos dos instrucciones en `steps`, una pareja de situación y resultado en `example` y una o más parejas de pregunta y respuesta en `faq`. La interfaz añade el paso de apertura. Reproduce los rótulos reales y explica los campos, errores y efectos sobre saldos o documentos. Usa cantidades ficticias verificables. Distingue la consulta de una operación irreversible.
3. Para cada pantalla, registra en `src/data/manual/screens.ts` la guía principal, el nombre de menú y las marcas como porcentajes de ancho y alto con su leyenda. Usa `home` para el tablero. Las guías de la misma pantalla se enlazan entre sí. Si una función desaparece, actualiza sus referencias y el flujo sustituto.
4. Actualiza la captura de la vista inicial si cambió su aspecto. Usa componentes reales con datos simulados, sin secretos, identificaciones ni cifras reales. Guarda el contenido de la pantalla a 1280 × 600 en `public/manual/RUTA.webp`, sustituyendo las barras por guiones. Comprueba las marcas en tamaño normal y ampliado.
5. Si cambia un proceso interno, explica cómo comprobar el efecto desde la aplicación. Evita prometer resultados que el flujo todavía no produce.

## Verificar y entregar

- Con Node 22 actualizado y las dependencias instaladas, ejecuta `npm run test:manual` antes de confirmar y `npm run test:manual -- SHA_BASE` para comparar toda la entrega. Revisa también `npm run typecheck` y `npm run build`.
- Ejecuta `npm run test:manual:ui` con Chromium o Chrome instalado. Define CHROME_PATH si no está en /usr/bin/chromium. La prueba renderiza el componente en aislamiento y no accede a datos contables.
- Con una cuenta autorizada de pruebas, abre el puerto 3003 y comprueba el enlace Ayuda de cada pantalla afectada, la ruta `/dashboard/manual#identificador`, el buscador, la impresión y la correspondencia real de los pasos. Contrasta en PostgreSQL y SQL Server las operaciones afectadas cuando estén disponibles. No uses datos de producción.
- Registra en la revisión los identificadores y enlaces, el comportamiento anterior y nuevo, los resultados y los bloqueos por motor. El control de Git detecta archivos modificados. El revisor confirma que el contenido corresponde a cada cambio. No declares verificados accesos o motores sin probarlos.
