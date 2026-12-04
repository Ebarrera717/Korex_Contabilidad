-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS ALMACENADOS (POSTGRESQL)
-- Archivo: SQL/Procedure/spCatalogParameterGuardar.sql
-- ============================================================================

CREATE OR REPLACE PROCEDURE public."spCatalogParameterGuardar"(
    IN p_id INT,
    IN p_category VARCHAR,
    IN p_code VARCHAR,
    IN p_name VARCHAR,
    IN p_dian_code VARCHAR DEFAULT NULL,
    IN p_description TEXT DEFAULT NULL,
    IN p_extra_json JSONB DEFAULT NULL,
    IN p_sort_order INT DEFAULT 0,
    IN p_is_active BOOLEAN DEFAULT true,
    INOUT p_out_id INT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_id IS NULL OR p_id = 0 THEN
        INSERT INTO public."AccountingCatalogParameter" (
            category, code, name, "dianCode", description, "extraJson", "sortOrder", "isActive", "createdAt", "updatedAt"
        ) VALUES (
            UPPER(TRIM(p_category)), TRIM(p_code), TRIM(p_name), NULLIF(TRIM(p_dian_code), ''), p_description, p_extra_json,
            COALESCE(p_sort_order, 0), COALESCE(p_is_active, true), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
        ON CONFLICT (category, code) DO UPDATE SET
            name = EXCLUDED.name,
            "dianCode" = EXCLUDED."dianCode",
            description = EXCLUDED.description,
            "extraJson" = EXCLUDED."extraJson",
            "sortOrder" = EXCLUDED."sortOrder",
            "isActive" = EXCLUDED."isActive",
            "updatedAt" = CURRENT_TIMESTAMP
        RETURNING id INTO p_out_id;
    ELSE
        UPDATE public."AccountingCatalogParameter"
        SET
            category = UPPER(TRIM(p_category)),
            code = TRIM(p_code),
            name = TRIM(p_name),
            "dianCode" = NULLIF(TRIM(p_dian_code), ''),
            description = p_description,
            "extraJson" = p_extra_json,
            "sortOrder" = COALESCE(p_sort_order, 0),
            "isActive" = COALESCE(p_is_active, "isActive"),
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = p_id;
        p_out_id := p_id;
    END IF;
END;
$$;
