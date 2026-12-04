---
name: paginacion-consultas-largas
description: Regla y patrón arquitectónico obligatorio para implementar y validar paginación en consultas largas, listados extensos y tablas operativas en PostgreSQL, SQL Server, APIs y Frontend de Korex sin afectar totales ni exportaciones.
---

# Paginación Obligatoria en Consultas Largas (`paginacion-consultas-largas`)

## Principio Universal de Arquitectura
Toda consulta, listado, historial, maestro extenso o tabla operativa susceptible de superar los **50 registros** en producción **DEBE incorporar paginación controlada** en su capa de consulta y en su interfaz de usuario, evitando la renderización masiva en el DOM y la transferencia innecesaria de miles de filas, **sin comprometer nunca la exactitud de los totalizadores, filtros ni exportaciones completas**.

---

## Directivas Obligatorias

1. **Paginación Estricta en Tablas y Consultas Largas (Frontend + Backend)**:
   - Ninguna pantalla de consulta operativa (comisiones, facturas, cotizaciones, auditoría, pagos, logs, vendedores/clientes/productos extensos) debe renderizar listas ilimitadas en una sola tabla HTML.
   - Todo listado largo debe ofrecer controles visibles de:
     - Página actual y total de páginas (`Página X de Y`).
     - Botones de navegación (`Anterior` / `Siguiente` o numeración).
     - Selector de registros por página (por ejemplo: `25`, `50`, `100`).
     - Conteo total de registros encontrados (`total`).

2. **Reinicio de Página ante Cambios de Filtro o Búsqueda**:
   - Cada vez que el usuario modifique un filtro, término de búsqueda o pestaña de datos, la página activa debe reiniciarse automáticamente a `1` para evitar vistas vacías por desplazamiento fuera de rango.

3. **Supremacía de Totales y Exportaciones Completas (`supremacia-funcionalidad-sobre-optimizacion`)**:
   - Los totalizadores financieros, resúmenes por servicio/categoría y exportaciones (Excel, PDF, Zeus ERP) **SIEMPRE deben calcularse sobre el universo completo de registros filtrados**, NUNCA únicamente sobre los registros de la página visible en pantalla.
   - Cuando exista selección múltiple en pantalla, debe quedar claro qué elementos están seleccionados sin perder la consistencia entre páginas si aplica.

4. **Compatibilidad Multibase (PostgreSQL + SQL Server)**:
   - **PostgreSQL**: Utilizar `ORDER BY <clave_deterministica> LIMIT $limit OFFSET $offset` (o `COUNT(*) OVER()`).
   - **SQL Server**: Utilizar `ORDER BY <clave_deterministica> OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`.
   - Nunca usar `OFFSET/FETCH` en SQL Server sin una cláusula `ORDER BY` explícita y determinística.
   - Cuando la paginación se realice sobre arreglos en memoria en APIs auxiliares, reutilizar el contrato estándar de `src/lib/pagination.ts` (`PaginatedResult<T>`: `{ data, total, page, limit, totalPages }`).

5. **Prohibición de Recortes Silenciosos sin Aviso**:
   - No se debe ocultar información detrás de un `TOP 100` o `LIMIT 200` sin paginación o sin indicador claro; si una consulta tiene más registros, el usuario debe poder navegar por todas las páginas hasta el final.

---

## Checklist de Validación Pre-Entrega
Antes de dar por terminado cualquier desarrollo con listados o consultas:
- [ ] ¿La tabla de resultados largos cuenta con paginación funcional (`page`, `pageSize`, `total`, navegación)?
- [ ] ¿Al aplicar un filtro o búsqueda, la página actual vuelve a `1`?
- [ ] ¿Los totalizadores, reportes y exportaciones Excel/PDF contemplan el 100% de los datos filtrados y no solo la página actual?
- [ ] ¿La consulta paginada funciona de manera equivalente en PostgreSQL y SQL Server con `ORDER BY` determinístico?
