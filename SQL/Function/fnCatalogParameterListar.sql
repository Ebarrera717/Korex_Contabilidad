-- ============================================================================
-- KOREX_CONTABILIDAD - FUNCIONES SQL (POSTGRESQL)
-- Archivo: SQL/Function/fnCatalogParameterListar.sql
-- ============================================================================

CREATE OR REPLACE FUNCTION public."fnCatalogParameterListar"(
    p_category VARCHAR DEFAULT NULL,
    p_only_active BOOLEAN DEFAULT false
)
RETURNS TABLE (
    id INT,
    category VARCHAR,
    code VARCHAR,
    name VARCHAR,
    "dianCode" VARCHAR,
    description TEXT,
    "extraJson" JSONB,
    "sortOrder" INT,
    "isSystem" BOOLEAN,
    "isActive" BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.category,
        p.code,
        p.name,
        p."dianCode",
        p.description,
        p."extraJson",
        p."sortOrder",
        p."isSystem",
        p."isActive"
    FROM public."AccountingCatalogParameter" p
    WHERE (p_category IS NULL OR p.category = UPPER(p_category))
      AND (NOT COALESCE(p_only_active, false) OR p."isActive" = true)
    ORDER BY p.category ASC, p."sortOrder" ASC, p.name ASC;
END;
$$;
