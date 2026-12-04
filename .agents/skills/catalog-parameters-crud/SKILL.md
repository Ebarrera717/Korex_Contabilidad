---
name: catalog-parameters-crud
description: Regla obligatoria y patrón universal de arquitectura para garantizar que absolutamente todos los parámetros, catálogos y listas maestras contables/fiscales (Tipos de Documento, Regímenes Tributarios, Responsabilidades DIAN, CIIU, Condiciones de Pago, etc.) se almacenen en base de datos (PostgreSQL + SQL Server) y cuenten con interfaz y API completas para crearse y modificarse.
---

# SKILL OBLIGATORIA: Parametrización Editable (Crear y Modificar) de Catálogos Contables y Fiscales

## 1. Principio Universal de Arquitectura

En **Korex_Contabilidad**, **ningún parámetro contable, tributario, de identificación o de configuración operativa puede existir únicamente como una lista estática quemada (hardcoded) en el código fuente**.

Todo catálogo o parámetro usado en formularios, validaciones fiscales, facturación electrónica o reportes oficiales (por ejemplo: Tipos de Documento de Identidad, Regímenes Tributarios, Responsabilidades Fiscales DIAN, Actividades Económicas CIIU, Condiciones de Pago, Códigos DANE de Ubicación, Tipos de Comprobante, etc.) **DEBE**:

1. **Persistirse en Base de Datos (PostgreSQL y SQL Server)** mediante tabla parametrizable (`AccountingCatalogParameter` o tabla maestra dedicada).
2. **Exponer Stored Procedures / Funciones en ambos motores** para listar, crear y modificar registros de forma idempotente.
3. **Contar con API REST multibase** que respete el aislamiento estricto de motor (`isSQLServerMode()`).
4. **Contar con Interfaz de Usuario (UI)** que permita **crear nuevos parámetros y modificar los existentes** (nombre, código oficial/DIAN, descripción, orden y estado activo/inactivo), accesible tanto desde el módulo de configuración/maestros como mediante acceso rápido desde las pantallas que consumen dichos parámetros.

---

## 2. Prohibiciones Explícitas

- ❌ **PROHIBIDO** definir arreglos estáticos (`const TAX_REGIMES = [...]`, `<option value="...">...</option>` sin respaldo en BD) como única fuente de verdad para catálogos operativos o fiscales.
- ❌ **PROHIBIDO** crear catálogos de solo lectura sin mecanismo de creación y edición para el usuario administrador/contador.
- ❌ **PROHIBIDO** implementar la gestión de parámetros únicamente en PostgreSQL o únicamente en SQL Server; ambos motores deben mantener paridad funcional y de semillas iniciales.

---

## 3. Estándar de Implementación Multibase

### Capa de Datos
- Tabla unificada `AccountingCatalogParameter` (o maestro dedicado en `TAB_CONFIG`) con al menos:
  - `id` (PK autoincremental)
  - `category` (identificador de catálogo, ej. `IDENTITY_DOCUMENT_TYPE`, `TAX_REGIME`, `FISCAL_RESPONSIBILITY`, `CIIU_ACTIVITY`, `PAYMENT_TERM`)
  - `code` (código único dentro de la categoría)
  - `name` (etiqueta visible)
  - `dianCode` (código oficial DIAN/DANE cuando aplique)
  - `description` (detalle operativo/normativo)
  - `extraJson` (metadatos extensibles en JSON)
  - `sortOrder` (orden de visualización)
  - `isActive` (habilitación lógica sin borrado destructivo)
- Procedimiento Almacenado `spCatalogParameterGuardar` en PostgreSQL y SQL Server para `INSERT` / `UPDATE` (upsert por `id` o `(category, code)`).

### Capa de API y Frontend
- Endpoint `/api/catalog-parameters` con `GET` (filtrado por `category` y `onlyActive`) y `POST` (creación y modificación).
- Componente reutilizable de gestión de parámetros (modal o vista CRUD) que permita seleccionar la categoría, listar registros, **crear** uno nuevo y **editar** cualquier registro existente.

---

## 4. Checklist de Verificación Obligatoria

Antes de dar por terminado cualquier desarrollo que involucre selectores, clasificaciones o parámetros contables/fiscales:
- [ ] ¿El catálogo está respaldado en tablas de PostgreSQL y SQL Server?
- [ ] ¿Existen semillas iniciales oficiales (DIAN / NIIF Colombia) cargadas de forma idempotente?
- [ ] ¿El usuario puede **crear** nuevos ítems del parámetro desde la UI?
- [ ] ¿El usuario puede **modificar** ítems existentes del parámetro desde la UI?
- [ ] ¿Los selectores de la pantalla consumen dinámicamente los registros activos desde la API/BD?
