---
name: dynamic-report-designer
description: Patrón universal de arquitectura para el Centro y Diseñador de Reportes Dinámicos con selección de fuentes de datos, columnas/campos personalizados, filtros en tiempo de ejecución, guardado de plantillas en BD (PostgreSQL + SQL Server), impresión y exportación a Excel y PDF.
---

# SKILL OBLIGATORIA: Centro y Diseñador de Reportes Dinámicos (Campos, Columnas y Filtros a Medida)

## 1. Principio Universal de Arquitectura

Todo sistema Korex / Agencias que requiera reportería operativa, contable o gerencial **DEBE** ofrecer un **Centro y Diseñador de Reportes Dinámicos** que permita al usuario:

1. **Elegir la Fuente de Datos** desde un catálogo controlado de entidades/tablas permitidas.
2. **Seleccionar las Columnas / Campos exactos** que desea visualizar, con nombres amigables, orden personalizable y opción de totalización numérica.
3. **Configurar Filtros Dinámicos** (fijos o solicitados en tiempo de ejecución al generar el informe).
4. **Guardar, Editar y Eliminar Plantillas de Reporte** en base de datos (PostgreSQL y SQL Server).
5. **Ejecutar, Imprimir y Exportar** el reporte resultante a **Excel (`.xlsx`)** y **PDF (`.pdf`)**.

---

## 2. Arquitectura Estándar en 4 Capas

### A. Catálogo Seguro de Metadatos (`/api/custom-reports/metadata`)
- Define explícitamente una **lista blanca (`ALLOWED_SOURCES`)** de tablas/entidades permitidas y sus columnas con:
  - `column`: nombre exacto de la columna en BD
  - `label`: etiqueta amigable en español
  - `type`: `'text' | 'number' | 'date' | 'boolean'`
- ❌ **PROHIBIDO** permitir consultas SQL arbitrarias sin validación de lista blanca en endpoints públicos.

### B. Persistencia Multibase de Plantillas (PostgreSQL + SQL Server)
- Almacena cada diseño de reporte en BD (`SavedReportQuery` o `CustomReportTemplate`) con:
  - `name` (nombre del reporte)
  - `description` (descripción opcional)
  - `module` (`'REPORT_DESIGNER'`)
  - `filtersJson` (JSON con `baseTable`, `selectedColumns`, `filters`, `sorts`)
- Debe operar en modo **aislamiento estricto de motor** (`isSQLServerMode()`).

### C. Motor de Ejecución Segura (`/api/custom-reports/[id]/execute`)
- Valida `baseTable` y cada columna seleccionada/filtrada contra la lista blanca de metadatos.
- Construye la consulta `SELECT` parametrizada (usando `@p0, @p1...` en SQL Server y `$1, $2...` en PostgreSQL).
- Aplica límite de seguridad (ej. `TOP 2000` / `LIMIT 2000`) y retorna filas + definición de columnas.

### D. Interfaz Visual en 3 Vistas (`list` | `builder` | `viewer`)
1. **Listado (`list`)**: tarjetas con los reportes guardados y acciones **Generar**, **Editar**, **Eliminar**, más el botón **`+ Diseñar Nuevo Reporte`**.
2. **Diseñador (`builder`)**:
   - Selección de fuente de datos.
   - Modal/panel de **Selección de Campos tipo chequeo** con buscador, reordenamiento (`↑`/`↓`), edición de etiqueta y bandera de totalización.
   - Configurador de **Filtros Dinámicos**.
3. **Visor (`viewer`)**:
   - Inputs de filtros en tiempo de ejecución.
   - Tabla de resultados con fila de totales.
   - Botones de **Imprimir**, **Exportar Excel** (`exceljs` / `xlsx`) y **Exportar PDF** (`jspdf` + `jspdf-autotable`).
