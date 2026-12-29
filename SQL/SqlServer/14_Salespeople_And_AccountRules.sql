-- ============================================================================
-- KOREX_CONTABILIDAD - MAESTRO DE VENDEDORES Y REGLAS OBLIGATORIAS DE CUENTA (SQL SERVER)
-- Archivo: SQL/SqlServer/14_Salespeople_And_AccountRules.sql
-- ============================================================================

IF OBJECT_ID('dbo.Salesperson', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[Salesperson] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(200) NOT NULL,
        [documentNumber] NVARCHAR(30) NULL,
        [email] NVARCHAR(150) NULL,
        [phone] NVARCHAR(50) NULL,
        [commissionRate] DECIMAL(18,4) NOT NULL DEFAULT 0,
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END;

IF COL_LENGTH('dbo.ThirdPartySubdivision', 'salespersonId') IS NULL
BEGIN
    ALTER TABLE dbo.[ThirdPartySubdivision]
        ADD [salespersonId] INT NULL CONSTRAINT [FK_ThirdPartySubdivision_Salesperson] REFERENCES dbo.[Salesperson]([id]);
END;

IF OBJECT_ID('dbo.AccountTypeRule', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[AccountTypeRule] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(40) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [requiresThirdParty] BIT NOT NULL DEFAULT 0,
        [requiresCostCenter] BIT NOT NULL DEFAULT 0,
        [requiresInvoice] BIT NOT NULL DEFAULT 0,
        [requiresDueDate] BIT NOT NULL DEFAULT 0,
        [requiresSalesperson] BIT NOT NULL DEFAULT 0,
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END;

IF COL_LENGTH('dbo.AccountTypeRule', 'requiresSalesperson') IS NULL
    ALTER TABLE dbo.[AccountTypeRule] ADD [requiresSalesperson] BIT NOT NULL DEFAULT 0;

IF COL_LENGTH('dbo.Account', 'accountTypeCode') IS NULL
    ALTER TABLE dbo.[Account] ADD [accountTypeCode] NVARCHAR(40) NULL;
IF COL_LENGTH('dbo.Account', 'requiresInvoice') IS NULL
    ALTER TABLE dbo.[Account] ADD [requiresInvoice] BIT NOT NULL DEFAULT 0;
IF COL_LENGTH('dbo.Account', 'requiresDueDate') IS NULL
    ALTER TABLE dbo.[Account] ADD [requiresDueDate] BIT NOT NULL DEFAULT 0;
IF COL_LENGTH('dbo.Account', 'requiresSalesperson') IS NULL
    ALTER TABLE dbo.[Account] ADD [requiresSalesperson] BIT NOT NULL DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'CAJA_BANCOS')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('CAJA_BANCOS', 'Caja y Bancos', 0, 0, 0, 0, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'CXC')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('CXC', 'Cuentas por Cobrar (Clientes)', 1, 0, 1, 1, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'CXP')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('CXP', 'Cuentas por Pagar (Proveedores)', 1, 0, 1, 1, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'INGRESOS')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('INGRESOS', 'Ingresos Operacionales', 1, 1, 0, 0, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'GASTOS')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('GASTOS', 'Gastos Administrativos y Ventas', 1, 1, 0, 0, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'COSTOS')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('COSTOS', 'Costos de Ventas y Operación', 0, 1, 0, 0, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.[AccountTypeRule] WHERE [code] = 'IMPUESTOS')
    INSERT INTO dbo.[AccountTypeRule] ([code], [name], [requiresThirdParty], [requiresCostCenter], [requiresInvoice], [requiresDueDate], [isActive])
    VALUES ('IMPUESTOS', 'Impuestos y Retenciones', 1, 0, 0, 0, 1);
GO
