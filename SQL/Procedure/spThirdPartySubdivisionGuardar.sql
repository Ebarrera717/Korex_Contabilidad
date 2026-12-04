-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS ALMACENADOS (POSTGRESQL)
-- Archivo: SQL/Procedure/spThirdPartySubdivisionGuardar.sql
-- ============================================================================

CREATE OR REPLACE PROCEDURE public."spThirdPartySubdivisionGuardar"(
    IN p_id INT,
    IN p_third_party_id INT,
    IN p_subdivision_type VARCHAR,
    IN p_code VARCHAR,
    IN p_name VARCHAR,
    IN p_commercial_name VARCHAR DEFAULT NULL,
    IN p_branch_address VARCHAR DEFAULT NULL,
    IN p_city VARCHAR DEFAULT NULL,
    IN p_municipality_code VARCHAR DEFAULT NULL,
    IN p_phone VARCHAR DEFAULT NULL,
    IN p_contact_name VARCHAR DEFAULT NULL,
    IN p_billing_email VARCHAR DEFAULT NULL,
    IN p_payment_term_code VARCHAR DEFAULT NULL,
    IN p_payment_days INT DEFAULT 0,
    IN p_credit_limit NUMERIC(18, 4) DEFAULT 0,
    IN p_account_id INT DEFAULT NULL,
    IN p_apply_retefuente BOOLEAN DEFAULT true,
    IN p_apply_reteica BOOLEAN DEFAULT false,
    IN p_apply_reteiva BOOLEAN DEFAULT false,
    IN p_price_list VARCHAR DEFAULT NULL,
    IN p_notes TEXT DEFAULT NULL,
    IN p_is_active BOOLEAN DEFAULT true,
    INOUT p_out_id INT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_id IS NULL OR p_id = 0 THEN
        INSERT INTO public."ThirdPartySubdivision" (
            "thirdPartyId", "subdivisionType", code, name, "commercialName",
            "branchAddress", city, "municipalityCode", phone, "contactName",
            "billingEmail", "paymentTermCode", "paymentDays", "creditLimit", "accountId",
            "applyRetefuente", "applyReteica", "applyReteiva", "priceList", notes,
            "isActive", "createdAt", "updatedAt"
        ) VALUES (
            p_third_party_id, UPPER(TRIM(p_subdivision_type)), TRIM(p_code), TRIM(p_name), p_commercial_name,
            p_branch_address, p_city, p_municipality_code, p_phone, p_contact_name,
            p_billing_email, p_payment_term_code, COALESCE(p_payment_days, 0), COALESCE(p_credit_limit, 0), p_account_id,
            COALESCE(p_apply_retefuente, true), COALESCE(p_apply_reteica, false), COALESCE(p_apply_reteiva, false), p_price_list, p_notes,
            COALESCE(p_is_active, true), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
        ON CONFLICT ("thirdPartyId", "subdivisionType", code) DO UPDATE SET
            name = EXCLUDED.name,
            "commercialName" = EXCLUDED."commercialName",
            "branchAddress" = EXCLUDED."branchAddress",
            city = EXCLUDED.city,
            "municipalityCode" = EXCLUDED."municipalityCode",
            phone = EXCLUDED.phone,
            "contactName" = EXCLUDED."contactName",
            "billingEmail" = EXCLUDED."billingEmail",
            "paymentTermCode" = EXCLUDED."paymentTermCode",
            "paymentDays" = EXCLUDED."paymentDays",
            "creditLimit" = EXCLUDED."creditLimit",
            "accountId" = EXCLUDED."accountId",
            "applyRetefuente" = EXCLUDED."applyRetefuente",
            "applyReteica" = EXCLUDED."applyReteica",
            "applyReteiva" = EXCLUDED."applyReteiva",
            "priceList" = EXCLUDED."priceList",
            notes = EXCLUDED.notes,
            "isActive" = EXCLUDED."isActive",
            "updatedAt" = CURRENT_TIMESTAMP
        RETURNING id INTO p_out_id;
    ELSE
        UPDATE public."ThirdPartySubdivision"
        SET
            "subdivisionType" = UPPER(TRIM(p_subdivision_type)),
            code = TRIM(p_code),
            name = TRIM(p_name),
            "commercialName" = p_commercial_name,
            "branchAddress" = p_branch_address,
            city = p_city,
            "municipalityCode" = p_municipality_code,
            phone = p_phone,
            "contactName" = p_contact_name,
            "billingEmail" = p_billing_email,
            "paymentTermCode" = p_payment_term_code,
            "paymentDays" = COALESCE(p_payment_days, 0),
            "creditLimit" = COALESCE(p_credit_limit, 0),
            "accountId" = p_account_id,
            "applyRetefuente" = COALESCE(p_apply_retefuente, true),
            "applyReteica" = COALESCE(p_apply_reteica, false),
            "applyReteiva" = COALESCE(p_apply_reteiva, false),
            "priceList" = p_price_list,
            notes = p_notes,
            "isActive" = COALESCE(p_is_active, "isActive"),
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = p_id;
        p_out_id := p_id;
    END IF;

    -- Sincronizar flags de cabecera en ThirdParty
    UPDATE public."ThirdParty"
    SET
        "isCustomer" = EXISTS (SELECT 1 FROM public."ThirdPartySubdivision" s WHERE s."thirdPartyId" = p_third_party_id AND s."subdivisionType" = 'CUSTOMER' AND s."isActive" = true),
        "isSupplier" = EXISTS (SELECT 1 FROM public."ThirdPartySubdivision" s WHERE s."thirdPartyId" = p_third_party_id AND s."subdivisionType" = 'SUPPLIER' AND s."isActive" = true),
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE id = p_third_party_id;
END;
$$;
