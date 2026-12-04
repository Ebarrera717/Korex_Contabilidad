-- ============================================================================
-- KOREX_CONTABILIDAD - SEMILLAS DE MAESTROS CONTABLES (SQL SERVER / T-SQL)
-- Archivo: SQL/SqlServer/02_Accounting_Seeds.sql
-- ============================================================================

-- 1. Roles por Defecto
SET IDENTITY_INSERT [dbo].[Role] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Role] WHERE [id] = 1)
    INSERT INTO [dbo].[Role] ([id], [name], [description], [permissions], [isActive])
    VALUES (1, 'SUPERADMINISTRADOR', 'Acceso total y configuración del sistema contable', '{"modules": {"accounting": true, "masters": true, "periods": true, "reports": true, "treasury": true, "receivables": true, "payables": true, "config": true, "manual": true}}', 1);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Role] WHERE [id] = 2)
    INSERT INTO [dbo].[Role] ([id], [name], [description], [permissions], [isActive])
    VALUES (2, 'CONTADOR_GENERAL', 'Gestión de comprobantes, balances, cierres y reportes contables', '{"modules": {"accounting": true, "masters": true, "periods": true, "reports": true, "treasury": true, "receivables": true, "payables": true, "config": false, "manual": true}}', 1);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Role] WHERE [id] = 3)
    INSERT INTO [dbo].[Role] ([id], [name], [description], [permissions], [isActive])
    VALUES (3, 'AUXILIAR_CONTABLE', 'Elaboración y edición de comprobantes en borrador', '{"modules": {"accounting": true, "masters": false, "periods": false, "reports": true, "treasury": false, "receivables": false, "payables": false, "config": false, "manual": true}}', 1);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Role] WHERE [id] = 4)
    INSERT INTO [dbo].[Role] ([id], [name], [description], [permissions], [isActive])
    VALUES (4, 'AUDITOR_FISCAL', 'Solo consulta y auditoría de libros y comprobantes', '{"modules": {"accounting": true, "masters": false, "periods": false, "reports": true, "treasury": false, "receivables": false, "payables": false, "config": false, "manual": true}}', 1);
SET IDENTITY_INSERT [dbo].[Role] OFF;

-- 2. Empresa Demostrativa por Defecto
SET IDENTITY_INSERT [dbo].[Company] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Company] WHERE [id] = 1)
    INSERT INTO [dbo].[Company] ([id], [code], [businessName], [tradeName], [documentType], [documentNumber], [verificationDigit], [city], [state], [country], [email], [taxRegime], [isActive])
    VALUES (1, 'EMP-01', 'EMPRESA DEMO CONTABLE S.A.S.', 'KOREX CONTABILIDAD DEMO', 'NIT', '900123456', '7', 'Bogotá D.C.', 'Cundinamarca', 'Colombia', 'contabilidad@korex.com.co', 'Régimen Ordinario', 1);
SET IDENTITY_INSERT [dbo].[Company] OFF;

-- 3. Tipos de Documento Contable Estándar en Colombia
SET IDENTITY_INSERT [dbo].[DocumentType] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'CC')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (1, 'CC', 'Comprobante de Contabilidad / Diario', 'CC', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'CE')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (2, 'CE', 'Comprobante de Egreso / Pago', 'CE', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'CI')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (3, 'CI', 'Comprobante de Ingreso / Recibo de Caja', 'CI', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'NC')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (4, 'NC', 'Nota Crédito', 'NC', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'ND')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (5, 'ND', 'Nota Débito', 'ND', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'FV')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (6, 'FV', 'Factura de Venta', 'FV', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'DS')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (7, 'DS', 'Documento Soporte en Adquisiciones', 'DS', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'CZ')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (8, 'CZ', 'Comprobante de Cierre Contable', 'CZ', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[DocumentType] WHERE [code] = 'AJ')
    INSERT INTO [dbo].[DocumentType] ([id], [code], [name], [prefix], [isAutomatic], [isActive]) VALUES (9, 'AJ', 'Comprobante de Ajustes / Reclasificaciones', 'AJ', 1, 1);
SET IDENTITY_INSERT [dbo].[DocumentType] OFF;

-- 4. Plan Único de Cuentas (PUC) Colombiano Base
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '1')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('1', 'ACTIVO', 1, 'DEBIT', 0, 0, 0, NULL, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '2')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('2', 'PASIVO', 1, 'CREDIT', 0, 0, 0, NULL, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '3')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('3', 'PATRIMONIO', 1, 'CREDIT', 0, 0, 0, NULL, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '4')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('4', 'INGRESOS', 1, 'CREDIT', 0, 0, 0, NULL, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '5')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('5', 'GASTOS', 1, 'DEBIT', 0, 0, 0, NULL, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '6')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('6', 'COSTOS DE VENTAS', 1, 'DEBIT', 0, 0, 0, NULL, 1);

-- Subcuentas
DECLARE @p1 INT = (SELECT [id] FROM [dbo].[Account] WHERE [code] = '1');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '11')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('11', 'DISPONIBLE', 2, 'DEBIT', 0, 0, 0, @p1, 1);

DECLARE @p11 INT = (SELECT [id] FROM [dbo].[Account] WHERE [code] = '11');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '1105')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('1105', 'CAJA', 3, 'DEBIT', 0, 0, 0, @p11, 1);

DECLARE @p1105 INT = (SELECT [id] FROM [dbo].[Account] WHERE [code] = '1105');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account] WHERE [code] = '110505')
    INSERT INTO [dbo].[Account] ([code], [name], [level], [nature], [allowsMovement], [requiresThirdParty], [requiresCostCenter], [parentId], [isActive])
    VALUES ('110505', 'CAJA GENERAL', 4, 'DEBIT', 1, 1, 0, @p1105, 1);

-- 5. Centros de Costo Iniciales
SET IDENTITY_INSERT [dbo].[CostCenter] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[CostCenter] WHERE [code] = '01')
    INSERT INTO [dbo].[CostCenter] ([id], [code], [name], [level], [isActive]) VALUES (1, '01', 'ADMINISTRACION GENERAL', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[CostCenter] WHERE [code] = '02')
    INSERT INTO [dbo].[CostCenter] ([id], [code], [name], [level], [isActive]) VALUES (2, '02', 'VENTAS Y COMERCIAL', 1, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[CostCenter] WHERE [code] = '03')
    INSERT INTO [dbo].[CostCenter] ([id], [code], [name], [level], [isActive]) VALUES (3, '03', 'OPERACIONES Y SERVICIOS', 1, 1);
SET IDENTITY_INSERT [dbo].[CostCenter] OFF;

-- 6. Bancos Base de Colombia
SET IDENTITY_INSERT [dbo].[Bank] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Bank] WHERE [code] = '007')
    INSERT INTO [dbo].[Bank] ([id], [code], [name], [nit], [isActive]) VALUES (1, '007', 'BANCOLOMBIA S.A.', '890903938-8', 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Bank] WHERE [code] = '001')
    INSERT INTO [dbo].[Bank] ([id], [code], [name], [nit], [isActive]) VALUES (2, '001', 'BANCO DE BOGOTA', '860002964-4', 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Bank] WHERE [code] = '051')
    INSERT INTO [dbo].[Bank] ([id], [code], [name], [nit], [isActive]) VALUES (3, '051', 'DAVIVIENDA S.A.', '860034313-7', 1);
SET IDENTITY_INSERT [dbo].[Bank] OFF;

-- 7. Semillas de Parámetros Contables y Fiscales (Colombia / DIAN)
DECLARE @CatalogSeeds TABLE (
    [category] NVARCHAR(80),
    [code] NVARCHAR(60),
    [name] NVARCHAR(255),
    [dianCode] NVARCHAR(40),
    [description] NVARCHAR(MAX),
    [sortOrder] INT,
    [isSystem] BIT
);

INSERT INTO @CatalogSeeds ([category], [code], [name], [dianCode], [description], [sortOrder], [isSystem]) VALUES
('IDENTITY_DOCUMENT_TYPE', 'NIT', 'NIT - Número de Identificación Tributaria', '31', 'Persona Jurídica o Natural comerciante ante DIAN', 1, 1),
('IDENTITY_DOCUMENT_TYPE', 'CC', 'Cédula de Ciudadanía', '13', 'Documento nacional de identidad colombiano', 2, 1),
('IDENTITY_DOCUMENT_TYPE', 'CE', 'Cédula de Extranjería', '22', 'Documento de identificación para extranjeros residentes', 3, 1),
('IDENTITY_DOCUMENT_TYPE', 'PASAPORTE', 'Pasaporte', '41', 'Pasaporte extranjero', 4, 1),
('IDENTITY_DOCUMENT_TYPE', 'TI', 'Tarjeta de Identidad', '12', 'Menor de edad colombiano', 5, 1),
('IDENTITY_DOCUMENT_TYPE', 'RC', 'Registro Civil', '11', 'Registro civil de nacimiento', 6, 1),
('IDENTITY_DOCUMENT_TYPE', 'TE', 'Tarjeta de Extranjería', '21', 'Tarjeta de extranjería', 7, 1),
('IDENTITY_DOCUMENT_TYPE', 'DIE', 'Documento de Identificación Extranjero', '42', 'Documento de identificación del exterior', 8, 1),
('IDENTITY_DOCUMENT_TYPE', 'PEP', 'Permiso Especial de Permanencia', '47', 'Permiso especial de permanencia', 9, 1),
('IDENTITY_DOCUMENT_TYPE', 'NIT_EXT', 'NIT de Otro País', '50', 'Identificación tributaria del exterior', 10, 1),
('IDENTITY_DOCUMENT_TYPE', 'NUIP', 'NUIP', '91', 'Número Único de Identificación Personal', 11, 1),
('TAX_REGIME', 'RESPONSABLE_IVA', 'Responsable de IVA (Régimen Común)', '48', 'Responsable del impuesto sobre las ventas - IVA', 1, 1),
('TAX_REGIME', 'NO_RESPONSABLE_IVA', 'No Responsable de IVA (Simplificado)', '49', 'Persona natural no responsable de IVA', 2, 1),
('TAX_REGIME', 'REGIMEN_SIMPLE', 'Régimen Simple de Tributación (RST)', 'O-47', 'Contribuyente inscrito en el Régimen Simple de Tributación', 3, 1),
('TAX_REGIME', 'GRAN_CONTRIBUYENTE', 'Gran Contribuyente', 'O-13', 'Calificado como Gran Contribuyente por la DIAN', 4, 1),
('TAX_REGIME', 'REGIMEN_ESPECIAL', 'Régimen Tributario Especial (ESAL)', '04', 'Entidad sin ánimo de lucro / Régimen Especial', 5, 1),
('FISCAL_RESPONSIBILITY', 'O-13', 'Gran Contribuyente', 'O-13', 'Gran contribuyente', 1, 1),
('FISCAL_RESPONSIBILITY', 'O-15', 'Autorretenedor', 'O-15', 'Autorretenedor de renta', 2, 1),
('FISCAL_RESPONSIBILITY', 'O-23', 'Agente de Retención IVA', 'O-23', 'Agente de retención en el impuesto sobre las ventas', 3, 1),
('FISCAL_RESPONSIBILITY', 'O-47', 'Régimen Simple de Tributación', 'O-47', 'Régimen Simple de Tributación - SIMPLE', 4, 1),
('FISCAL_RESPONSIBILITY', 'R-99-PN', 'No Aplica - Otros', 'R-99-PN', 'No responsable / Otros regímenes', 5, 1),
('CIIU_ACTIVITY', '4690', 'Comercio al por mayor no especializado', '4690', 'Comercio general al por mayor', 1, 0),
('CIIU_ACTIVITY', '6201', 'Actividades de desarrollo de sistemas informáticos', '6201', 'Desarrollo de software y consultoría TI', 2, 0),
('CIIU_ACTIVITY', '6920', 'Actividades de contabilidad, teneduría de libros y auditoría', '6920', 'Servicios contables y tributarios', 3, 0),
('CIIU_ACTIVITY', '7020', 'Actividades de consultoría de gestión', '7020', 'Consultoría empresarial', 4, 0),
('CIIU_ACTIVITY', '7911', 'Actividades de las agencias de viaje', '7911', 'Agencias de viajes', 5, 0),
('PAYMENT_TERM', 'CONTADO', 'Contado (0 días)', '1', 'Pago inmediato contra entrega o factura', 1, 1),
('PAYMENT_TERM', 'CREDITO_15', 'Crédito 15 días', '2', 'Plazo de pago a 15 días calendario', 2, 1),
('PAYMENT_TERM', 'CREDITO_30', 'Crédito 30 días', '2', 'Plazo de pago a 30 días calendario', 3, 1),
('PAYMENT_TERM', 'CREDITO_60', 'Crédito 60 días', '2', 'Plazo de pago a 60 días calendario', 4, 1),
('PAYMENT_TERM', 'CREDITO_90', 'Crédito 90 días', '2', 'Plazo de pago a 90 días calendario', 5, 1);

INSERT INTO [dbo].[AccountingCatalogParameter] ([category], [code], [name], [dianCode], [description], [sortOrder], [isSystem], [isActive])
SELECT s.[category], s.[code], s.[name], s.[dianCode], s.[description], s.[sortOrder], s.[isSystem], 1
FROM @CatalogSeeds s
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[AccountingCatalogParameter] p
    WHERE p.[category] = s.[category] AND p.[code] = s.[code]
);

