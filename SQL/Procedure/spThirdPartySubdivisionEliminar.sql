-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS ALMACENADOS (POSTGRESQL)
-- Archivo: SQL/Procedure/spThirdPartySubdivisionEliminar.sql
-- ============================================================================

CREATE OR REPLACE PROCEDURE public."spThirdPartySubdivisionEliminar"(
    IN p_id INT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_tp_id INT;
BEGIN
    SELECT "thirdPartyId" INTO v_tp_id FROM public."ThirdPartySubdivision" WHERE id = p_id;
    DELETE FROM public."ThirdPartySubdivision" WHERE id = p_id;

    IF v_tp_id IS NOT NULL THEN
        UPDATE public."ThirdParty"
        SET
            "isCustomer" = EXISTS (SELECT 1 FROM public."ThirdPartySubdivision" s WHERE s."thirdPartyId" = v_tp_id AND s."subdivisionType" = 'CUSTOMER' AND s."isActive" = true),
            "isSupplier" = EXISTS (SELECT 1 FROM public."ThirdPartySubdivision" s WHERE s."thirdPartyId" = v_tp_id AND s."subdivisionType" = 'SUPPLIER' AND s."isActive" = true),
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = v_tp_id;
    END IF;
END;
$$;
