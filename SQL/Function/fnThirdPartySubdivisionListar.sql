-- ============================================================================
-- KOREX_CONTABILIDAD - FUNCIONES SQL (POSTGRESQL)
-- Archivo: SQL/Function/fnThirdPartySubdivisionListar.sql
-- ============================================================================

CREATE OR REPLACE FUNCTION public."fnThirdPartySubdivisionListar"(
    p_third_party_id INT DEFAULT NULL,
    p_subdivision_type VARCHAR DEFAULT NULL
)
RETURNS TABLE (
    id INT,
    "thirdPartyId" INT,
    "subdivisionType" VARCHAR,
    code VARCHAR,
    name VARCHAR,
    "commercialName" VARCHAR,
    "branchAddress" VARCHAR,
    city VARCHAR,
    "municipalityCode" VARCHAR,
    phone VARCHAR,
    "contactName" VARCHAR,
    "billingEmail" VARCHAR,
    "paymentTermCode" VARCHAR,
    "paymentDays" INT,
    "creditLimit" NUMERIC(18, 4),
    "accountId" INT,
    "applyRetefuente" BOOLEAN,
    "applyReteica" BOOLEAN,
    "applyReteiva" BOOLEAN,
    "priceList" VARCHAR,
    notes TEXT,
    "isActive" BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.id,
        s."thirdPartyId",
        s."subdivisionType",
        s.code,
        s.name,
        s."commercialName",
        s."branchAddress",
        s.city,
        s."municipalityCode",
        s.phone,
        s."contactName",
        s."billingEmail",
        s."paymentTermCode",
        s."paymentDays",
        s."creditLimit",
        s."accountId",
        s."applyRetefuente",
        s."applyReteica",
        s."applyReteiva",
        s."priceList",
        s.notes,
        s."isActive"
    FROM public."ThirdPartySubdivision" s
    WHERE (p_third_party_id IS NULL OR s."thirdPartyId" = p_third_party_id)
      AND (p_subdivision_type IS NULL OR s."subdivisionType" = UPPER(p_subdivision_type))
    ORDER BY s."subdivisionType" ASC, s.code ASC;
END;
$$;
