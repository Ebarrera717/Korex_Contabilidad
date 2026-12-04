-- ============================================================================
-- KOREX_CONTABILIDAD - SEMILLAS DE PARAMETROS CONTABLES Y FISCALES (POSTGRESQL)
-- Archivo: SQL/Data/05_Catalog_Parameters_Seeds.sql
-- ============================================================================

INSERT INTO public."AccountingCatalogParameter" (category, code, name, "dianCode", description, "sortOrder", "isSystem", "isActive")
VALUES
-- Tipos de Documento de Identidad (Anexo Técnico DIAN)
('IDENTITY_DOCUMENT_TYPE', 'NIT', 'NIT - Número de Identificación Tributaria', '31', 'Persona Jurídica o Natural comerciante ante DIAN', 1, true, true),
('IDENTITY_DOCUMENT_TYPE', 'CC', 'Cédula de Ciudadanía', '13', 'Documento nacional de identidad colombiano', 2, true, true),
('IDENTITY_DOCUMENT_TYPE', 'CE', 'Cédula de Extranjería', '22', 'Documento de identificación para extranjeros residentes', 3, true, true),
('IDENTITY_DOCUMENT_TYPE', 'PASAPORTE', 'Pasaporte', '41', 'Pasaporte extranjero', 4, true, true),
('IDENTITY_DOCUMENT_TYPE', 'TI', 'Tarjeta de Identidad', '12', 'Menor de edad colombiano', 5, true, true),
('IDENTITY_DOCUMENT_TYPE', 'RC', 'Registro Civil', '11', 'Registro civil de nacimiento', 6, true, true),
('IDENTITY_DOCUMENT_TYPE', 'TE', 'Tarjeta de Extranjería', '21', 'Tarjeta de extranjería', 7, true, true),
('IDENTITY_DOCUMENT_TYPE', 'DIE', 'Documento de Identificación Extranjero', '42', 'Documento de identificación del exterior', 8, true, true),
('IDENTITY_DOCUMENT_TYPE', 'PEP', 'Permiso Especial de Permanencia', '47', 'Permiso especial de permanencia', 9, true, true),
('IDENTITY_DOCUMENT_TYPE', 'NIT_EXT', 'NIT de Otro País', '50', 'Identificación tributaria del exterior', 10, true, true),
('IDENTITY_DOCUMENT_TYPE', 'NUIP', 'NUIP', '91', 'Número Único de Identificación Personal', 11, true, true),

-- Regímenes Tributarios (Colombia / DIAN)
('TAX_REGIME', 'RESPONSABLE_IVA', 'Responsable de IVA (Régimen Común)', '48', 'Responsable del impuesto sobre las ventas - IVA', 1, true, true),
('TAX_REGIME', 'NO_RESPONSABLE_IVA', 'No Responsable de IVA (Simplificado)', '49', 'Persona natural no responsable de IVA', 2, true, true),
('TAX_REGIME', 'REGIMEN_SIMPLE', 'Régimen Simple de Tributación (RST)', 'O-47', 'Contribuyente inscrito en el Régimen Simple de Tributación', 3, true, true),
('TAX_REGIME', 'GRAN_CONTRIBUYENTE', 'Gran Contribuyente', 'O-13', 'Calificado como Gran Contribuyente por la DIAN', 4, true, true),
('TAX_REGIME', 'REGIMEN_ESPECIAL', 'Régimen Tributario Especial (ESAL)', '04', 'Entidad sin ánimo de lucro / Régimen Especial', 5, true, true),

-- Responsabilidades Fiscales DIAN (Casilla 53 RUT)
('FISCAL_RESPONSIBILITY', 'O-13', 'Gran Contribuyente', 'O-13', 'Gran contribuyente', 1, true, true),
('FISCAL_RESPONSIBILITY', 'O-15', 'Autorretenedor', 'O-15', 'Autorretenedor de renta', 2, true, true),
('FISCAL_RESPONSIBILITY', 'O-23', 'Agente de Retención IVA', 'O-23', 'Agente de retención en el impuesto sobre las ventas', 3, true, true),
('FISCAL_RESPONSIBILITY', 'O-47', 'Régimen Simple de Tributación', 'O-47', 'Régimen Simple de Tributación - SIMPLE', 4, true, true),
('FISCAL_RESPONSIBILITY', 'R-99-PN', 'No Aplica - Otros', 'R-99-PN', 'No responsable / Otros regímenes', 5, true, true),

-- Actividades Económicas CIIU (Principales)
('CIIU_ACTIVITY', '4690', 'Comercio al por mayor no especializado', '4690', 'Comercio general al por mayor', 1, false, true),
('CIIU_ACTIVITY', '6201', 'Actividades de desarrollo de sistemas informáticos', '6201', 'Desarrollo de software y consultoría TI', 2, false, true),
('CIIU_ACTIVITY', '6920', 'Actividades de contabilidad, teneduría de libros y auditoría', '6920', 'Servicios contables y tributarios', 3, false, true),
('CIIU_ACTIVITY', '7020', 'Actividades de consultoría de gestión', '7020', 'Consultoría empresarial', 4, false, true),
('CIIU_ACTIVITY', '7911', 'Actividades de las agencias de viaje', '7911', 'Agencias de viajes', 5, false, true),

-- Condiciones de Pago
('PAYMENT_TERM', 'CONTADO', 'Contado (0 días)', '1', 'Pago inmediato contra entrega o factura', 1, true, true),
('PAYMENT_TERM', 'CREDITO_15', 'Crédito 15 días', '2', 'Plazo de pago a 15 días calendario', 2, true, true),
('PAYMENT_TERM', 'CREDITO_30', 'Crédito 30 días', '2', 'Plazo de pago a 30 días calendario', 3, true, true),
('PAYMENT_TERM', 'CREDITO_60', 'Crédito 60 días', '2', 'Plazo de pago a 60 días calendario', 4, true, true),
('PAYMENT_TERM', 'CREDITO_90', 'Crédito 90 días', '2', 'Plazo de pago a 90 días calendario', 5, true, true)
ON CONFLICT (category, code) DO NOTHING;
