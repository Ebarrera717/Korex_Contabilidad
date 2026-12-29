-- ============================================================================
-- KOREX_CONTABILIDAD - SCRIPT CONSOLIDADO DE ACTUALIZACION (SQL SERVER)
-- GENERADO AUTOMATICAMENTE: 2026-12-29T21:11:01.074Z
-- ============================================================================

-- --- OBJETO T-SQL: 01_Accounting_Masters_Tables.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - DDL DE TABLAS MAESTRAS (SQL SERVER / T-SQL)
-- Archivo: SQL/SqlServer/01_Accounting_Masters_Tables.sql
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Company]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Company] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(50) NOT NULL UNIQUE,
        [businessName] NVARCHAR(255) NOT NULL,
        [tradeName] NVARCHAR(255) NULL,
        [documentType] NVARCHAR(20) NOT NULL CONSTRAINT DF_Company_docType DEFAULT 'NIT',
        [documentNumber] NVARCHAR(50) NOT NULL UNIQUE,
        [verificationDigit] NVARCHAR(2) NULL,
        [address] NVARCHAR(255) NULL,
        [city] NVARCHAR(100) NULL,
        [state] NVARCHAR(100) NULL,
        [country] NVARCHAR(100) NOT NULL CONSTRAINT DF_Company_country DEFAULT 'Colombia',
        [phone] NVARCHAR(50) NULL,
        [email] NVARCHAR(150) NULL,
        [legalRepresentative] NVARCHAR(255) NULL,
        [taxRegime] NVARCHAR(100) NULL,
        [fiscalResponsibilities] NVARCHAR(255) NULL,
        [economicActivityCode] NVARCHAR(20) NULL,
        [logo] VARBINARY(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_Company_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Company_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Company_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Role]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Role] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [name] NVARCHAR(100) NOT NULL UNIQUE,
        [description] NVARCHAR(255) NULL,
        [permissions] NVARCHAR(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_Role_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Role_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Role_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[User]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[User] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [name] NVARCHAR(150) NOT NULL,
        [email] NVARCHAR(150) NOT NULL UNIQUE,
        [passwordHash] NVARCHAR(255) NOT NULL,
        [roleId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Role]([id]),
        [companyId] INT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [resetPasswordToken] NVARCHAR(255) NULL,
        [resetPasswordExpires] DATETIME2 NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_User_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_User_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_User_updatedAt DEFAULT GETDATE()
    );
END;

-- Reemplazar UNIQUE sobre resetPasswordToken (que en SQL Server solo permite un NULL) por índice único filtrado
DECLARE @uqResetName NVARCHAR(256);
SELECT @uqResetName = kc.name
FROM sys.key_constraints kc
INNER JOIN sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id
INNER JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
WHERE kc.parent_object_id = OBJECT_ID(N'[dbo].[User]')
  AND kc.type = 'UQ'
  AND c.name = 'resetPasswordToken';
IF @uqResetName IS NOT NULL
BEGIN
    EXEC(N'ALTER TABLE [dbo].[User] DROP CONSTRAINT [' + @uqResetName + ']');
END;
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE object_id = OBJECT_ID(N'[dbo].[User]') AND name = N'UQ_User_resetPasswordToken')
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UQ_User_resetPasswordToken] ON [dbo].[User]([resetPasswordToken]) WHERE [resetPasswordToken] IS NOT NULL;
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Account]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Account] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(255) NOT NULL,
        [level] INT NOT NULL,
        [nature] NVARCHAR(10) NOT NULL, -- 'DEBIT' o 'CREDIT'
        [allowsMovement] BIT NOT NULL CONSTRAINT DF_Account_allowsMovement DEFAULT 0,
        [requiresThirdParty] BIT NOT NULL CONSTRAINT DF_Account_reqThird DEFAULT 0,
        [requiresCostCenter] BIT NOT NULL CONSTRAINT DF_Account_reqCC DEFAULT 0,
        [parentId] INT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [isActive] BIT NOT NULL CONSTRAINT DF_Account_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Account_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Account_updatedAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_Account_code] ON [dbo].[Account]([code]);
    CREATE NONCLUSTERED INDEX [IX_Account_level] ON [dbo].[Account]([level]);
    CREATE NONCLUSTERED INDEX [IX_Account_parentId] ON [dbo].[Account]([parentId]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ThirdParty]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ThirdParty] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [documentType] NVARCHAR(20) NOT NULL CONSTRAINT DF_TP_docType DEFAULT 'NIT',
        [documentNumber] NVARCHAR(50) NOT NULL UNIQUE,
        [verificationDigit] NVARCHAR(2) NULL,
        [businessName] NVARCHAR(255) NULL,
        [firstName] NVARCHAR(100) NULL,
        [secondName] NVARCHAR(100) NULL,
        [firstLastName] NVARCHAR(100) NULL,
        [secondLastName] NVARCHAR(100) NULL,
        [fullName] NVARCHAR(255) NOT NULL,
        [personType] NVARCHAR(20) NOT NULL CONSTRAINT DF_TP_personType DEFAULT 'JURIDICA',
        [address] NVARCHAR(255) NULL,
        [city] NVARCHAR(100) NULL,
        [state] NVARCHAR(100) NULL,
        [country] NVARCHAR(100) NOT NULL CONSTRAINT DF_TP_country DEFAULT 'Colombia',
        [phone] NVARCHAR(50) NULL,
        [email] NVARCHAR(150) NULL,
        [isCustomer] BIT NOT NULL CONSTRAINT DF_TP_isCustomer DEFAULT 0,
        [isSupplier] BIT NOT NULL CONSTRAINT DF_TP_isSupplier DEFAULT 0,
        [isEmployee] BIT NOT NULL CONSTRAINT DF_TP_isEmployee DEFAULT 0,
        [isPartner] BIT NOT NULL CONSTRAINT DF_TP_isPartner DEFAULT 0,
        [isOther] BIT NOT NULL CONSTRAINT DF_TP_isOther DEFAULT 0,
        [taxRegime] NVARCHAR(100) NULL,
        [fiscalResponsibilities] NVARCHAR(255) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_TP_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_TP_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_TP_updatedAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_ThirdParty_document] ON [dbo].[ThirdParty]([documentNumber]);
    CREATE NONCLUSTERED INDEX [IX_ThirdParty_fullName] ON [dbo].[ThirdParty]([fullName]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CostCenter]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[CostCenter] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [level] INT NOT NULL CONSTRAINT DF_CC_level DEFAULT 1,
        [parentId] INT NULL FOREIGN KEY REFERENCES [dbo].[CostCenter]([id]),
        [isActive] BIT NOT NULL CONSTRAINT DF_CC_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_CC_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_CC_updatedAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_CostCenter_code] ON [dbo].[CostCenter]([code]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Bank]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Bank] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [nit] NVARCHAR(50) NULL,
        [phone] NVARCHAR(50) NULL,
        [contactName] NVARCHAR(150) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_Bank_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Bank_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Bank_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[BankAccount]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[BankAccount] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [bankId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Bank]([id]),
        [accountId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [accountNumber] NVARCHAR(50) NOT NULL,
        [accountType] NVARCHAR(30) NOT NULL CONSTRAINT DF_BA_type DEFAULT 'AHORROS',
        [currency] NVARCHAR(10) NOT NULL CONSTRAINT DF_BA_curr DEFAULT 'COP',
        [description] NVARCHAR(255) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_BA_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_BA_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_BA_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_BankAccount_num] UNIQUE ([bankId], [accountNumber])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[DocumentType]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[DocumentType] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(20) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [prefix] NVARCHAR(10) NULL,
        [isAutomatic] BIT NOT NULL CONSTRAINT DF_DocType_isAuto DEFAULT 1,
        [isActive] BIT NOT NULL CONSTRAINT DF_DocType_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_DocType_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_DocType_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Consecutive]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Consecutive] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [prefix] NVARCHAR(10) NULL,
        [currentNumber] INT NOT NULL CONSTRAINT DF_Consec_curr DEFAULT 1,
        [initialNumber] INT NOT NULL CONSTRAINT DF_Consec_init DEFAULT 1,
        [finalNumber] INT NULL,
        [fiscalYear] INT NOT NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_Consec_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Consec_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Consec_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_Consecutive_doc_year] UNIQUE ([documentTypeId], [fiscalYear], [prefix])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FiscalPeriod]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FiscalPeriod] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [year] INT NOT NULL,
        [month] INT NOT NULL,
        [startDate] DATETIME2 NOT NULL,
        [endDate] DATETIME2 NOT NULL,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_FP_status DEFAULT 'OPEN',
        [closedAt] DATETIME2 NULL,
        [closedBy] INT NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_FP_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_FP_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_FiscalPeriod_ym] UNIQUE ([year], [month])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[TaxConcept]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[TaxConcept] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [type] NVARCHAR(30) NOT NULL,
        [ratePercentage] DECIMAL(6, 4) NOT NULL,
        [minimumBaseAmount] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_Tax_minBase DEFAULT 0,
        [accountDebitId] INT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [accountCreditId] INT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [isActive] BIT NOT NULL CONSTRAINT DF_Tax_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Tax_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_Tax_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SystemParameter]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[SystemParameter] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(100) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [value] NVARCHAR(MAX) NULL,
        [description] NVARCHAR(255) NULL,
        [category] NVARCHAR(50) NOT NULL CONSTRAINT DF_SysParam_cat DEFAULT 'GENERAL',
        [isEditable] BIT NOT NULL CONSTRAINT DF_SysParam_edit DEFAULT 1,
        [isEncrypted] BIT NOT NULL CONSTRAINT DF_SysParam_enc DEFAULT 0,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_SysParam_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_SysParam_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[TraceabilityLog]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[TraceabilityLog] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [code] NVARCHAR(100) NOT NULL,
        [userId] INT NULL,
        [origin] NVARCHAR(50) NOT NULL CONSTRAINT DF_Trace_origin DEFAULT 'WEB',
        [module] NVARCHAR(100) NOT NULL,
        [screen] NVARCHAR(100) NULL,
        [action] NVARCHAR(100) NOT NULL,
        [process] NVARCHAR(150) NULL,
        [eventType] NVARCHAR(50) NOT NULL,
        [stepName] NVARCHAR(150) NOT NULL,
        [spName] NVARCHAR(150) NULL,
        [endpoint] NVARCHAR(255) NULL,
        [durationMs] INT NOT NULL CONSTRAINT DF_Trace_dur DEFAULT 0,
        [status] NVARCHAR(50) NOT NULL CONSTRAINT DF_Trace_stat DEFAULT 'SUCCESS',
        [inputData] NVARCHAR(MAX) NULL,
        [outputData] NVARCHAR(MAX) NULL,
        [techMessage] NVARCHAR(MAX) NULL,
        [functionalMessage] NVARCHAR(MAX) NULL,
        [stackTrace] NVARCHAR(MAX) NULL,
        [affectedId] NVARCHAR(100) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_Trace_createdAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_Traceability_code] ON [dbo].[TraceabilityLog]([code]);
    CREATE NONCLUSTERED INDEX [IX_Traceability_module] ON [dbo].[TraceabilityLog]([module]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[JournalEntry]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[JournalEntry] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [consecutiveNumber] INT NOT NULL CONSTRAINT DF_JE_consNum DEFAULT 1,
        [consecutive] INT NOT NULL CONSTRAINT DF_JE_cons DEFAULT 1,
        [entryNumber] NVARCHAR(50) NULL,
        [entryDate] DATETIME2 NOT NULL,
        [thirdPartyId] INT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [concept] NVARCHAR(255) NOT NULL,
        [observation] NVARCHAR(MAX) NULL,
        [totalDebit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JE_debit DEFAULT 0,
        [totalCredit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JE_credit DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_JE_status DEFAULT 'DRAFT',
        [createdById] INT NOT NULL,
        [postedAt] DATETIME2 NULL,
        [annulledAt] DATETIME2 NULL,
        [annulmentReason] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_JE_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_JE_updatedAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_JournalEntry_date] ON [dbo].[JournalEntry]([entryDate]);
    CREATE NONCLUSTERED INDEX [IX_JournalEntry_status] ON [dbo].[JournalEntry]([status]);
    CREATE NONCLUSTERED INDEX [IX_JournalEntry_doc] ON [dbo].[JournalEntry]([documentTypeId], [consecutiveNumber]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[JournalEntryLine]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[JournalEntryLine] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [journalEntryId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]) ON DELETE CASCADE,
        [lineNumber] INT NOT NULL CONSTRAINT DF_JEL_lineNum DEFAULT 1,
        [accountId] INT NOT NULL,
        [thirdPartyId] INT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [costCenterId] INT NULL FOREIGN KEY REFERENCES [dbo].[CostCenter]([id]),
        [debit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JEL_debit DEFAULT 0,
        [credit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JEL_credit DEFAULT 0,
        [baseAmount] DECIMAL(18, 4) NULL CONSTRAINT DF_JEL_base DEFAULT 0,
        [description] NVARCHAR(255) NULL,
        [documentReference] NVARCHAR(100) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_JEL_createdAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_JournalLine_entry] ON [dbo].[JournalEntryLine]([journalEntryId]);
    CREATE NONCLUSTERED INDEX [IX_JournalLine_account] ON [dbo].[JournalEntryLine]([accountId]);
    CREATE NONCLUSTERED INDEX [IX_JournalLine_third] ON [dbo].[JournalEntryLine]([thirdPartyId]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[JournalEntryItem]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[JournalEntryItem] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [journalEntryId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]) ON DELETE CASCADE,
        [accountId] INT NOT NULL,
        [thirdPartyId] INT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [costCenterId] INT NULL FOREIGN KEY REFERENCES [dbo].[CostCenter]([id]),
        [debit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JEI_debit DEFAULT 0,
        [credit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_JEI_credit DEFAULT 0,
        [baseAmount] DECIMAL(18, 4) NULL CONSTRAINT DF_JEI_base DEFAULT 0,
        [description] NVARCHAR(255) NULL,
        [documentReference] NVARCHAR(100) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_JEI_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_JEI_updatedAt DEFAULT GETDATE()
    );
END;

-- Extensiones de Terceros para Facturación Electrónica e Informes Fiscales (Colombia / DIAN)
IF COL_LENGTH('dbo.ThirdParty', 'tradeName') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [tradeName] NVARCHAR(255) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'billingEmail') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [billingEmail] NVARCHAR(150) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'postalCode') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [postalCode] NVARCHAR(20) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'municipalityCode') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [municipalityCode] NVARCHAR(20) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'departmentCode') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [departmentCode] NVARCHAR(10) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'countryCode') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [countryCode] NVARCHAR(10) NOT NULL CONSTRAINT DF_TP_countryCode DEFAULT 'CO';
IF COL_LENGTH('dbo.ThirdParty', 'ciiuCode') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [ciiuCode] NVARCHAR(20) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'mercantileRegistration') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [mercantileRegistration] NVARCHAR(50) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'mobilePhone') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [mobilePhone] NVARCHAR(50) NULL;
IF COL_LENGTH('dbo.ThirdParty', 'taxpayerType') IS NULL ALTER TABLE [dbo].[ThirdParty] ADD [taxpayerType] NVARCHAR(10) NOT NULL CONSTRAINT DF_TP_taxpayerType DEFAULT '1';

-- Tabla Universal de Parámetros Contables y Fiscales (Skill: catalog-parameters-crud)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[AccountingCatalogParameter]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[AccountingCatalogParameter] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [category] NVARCHAR(80) NOT NULL,
        [code] NVARCHAR(60) NOT NULL,
        [name] NVARCHAR(255) NOT NULL,
        [dianCode] NVARCHAR(40) NULL,
        [description] NVARCHAR(MAX) NULL,
        [extraJson] NVARCHAR(MAX) NULL,
        [sortOrder] INT NOT NULL CONSTRAINT DF_ACP_sort DEFAULT 0,
        [isSystem] BIT NOT NULL CONSTRAINT DF_ACP_sys DEFAULT 0,
        [isActive] BIT NOT NULL CONSTRAINT DF_ACP_active DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_ACP_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_ACP_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_AccountingCatalogParameter_cat_code] UNIQUE ([category], [code])
    );
    CREATE NONCLUSTERED INDEX [IX_CatalogParam_category] ON [dbo].[AccountingCatalogParameter]([category]);
END;

-- Tabla de Subdivisiones de Tercero (Clientes y Proveedores múltiples por Tercero)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ThirdPartySubdivision]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ThirdPartySubdivision] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [thirdPartyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]) ON DELETE CASCADE,
        [subdivisionType] NVARCHAR(20) NOT NULL, -- 'CUSTOMER' | 'SUPPLIER'
        [code] NVARCHAR(50) NOT NULL,
        [name] NVARCHAR(255) NOT NULL,
        [commercialName] NVARCHAR(255) NULL,
        [branchAddress] NVARCHAR(255) NULL,
        [city] NVARCHAR(100) NULL,
        [municipalityCode] NVARCHAR(20) NULL,
        [phone] NVARCHAR(50) NULL,
        [contactName] NVARCHAR(150) NULL,
        [billingEmail] NVARCHAR(150) NULL,
        [paymentTermCode] NVARCHAR(50) NULL,
        [paymentDays] INT NOT NULL CONSTRAINT DF_TPS_payDays DEFAULT 0,
        [creditLimit] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_TPS_creditLimit DEFAULT 0,
        [accountId] INT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [applyRetefuente] BIT NOT NULL CONSTRAINT DF_TPS_retefuente DEFAULT 1,
        [applyReteica] BIT NOT NULL CONSTRAINT DF_TPS_reteica DEFAULT 0,
        [applyReteiva] BIT NOT NULL CONSTRAINT DF_TPS_reteiva DEFAULT 0,
        [priceList] NVARCHAR(50) NULL,
        [notes] NVARCHAR(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_TPS_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_TPS_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_TPS_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_ThirdPartySubdivision_tp_type_code] UNIQUE ([thirdPartyId], [subdivisionType], [code])
    );
    CREATE NONCLUSTERED INDEX [IX_TPSubdiv_tp] ON [dbo].[ThirdPartySubdivision]([thirdPartyId]);
    CREATE NONCLUSTERED INDEX [IX_TPSubdiv_type] ON [dbo].[ThirdPartySubdivision]([subdivisionType]);
END;

-- Tabla de Consultas Recurrentes Guardadas
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SavedReportQuery]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[SavedReportQuery] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [name] NVARCHAR(150) NOT NULL,
        [description] NVARCHAR(255) NULL,
        [module] NVARCHAR(60) NOT NULL CONSTRAINT DF_SRQ_mod DEFAULT 'ACCOUNTING_QUERY',
        [filtersJson] NVARCHAR(MAX) NOT NULL,
        [createdById] INT NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_SRQ_active DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_SRQ_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_SRQ_updatedAt DEFAULT GETDATE()
    );
END;




GO

-- --- OBJETO T-SQL: 02_Accounting_Seeds.sql ---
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


GO

-- --- OBJETO T-SQL: 03_Functions_And_SPs.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS Y FUNCIONES T-SQL (SQL SERVER)
-- Archivo: SQL/SqlServer/03_Functions_And_SPs.sql
-- ============================================================================

-- 1. spCompanyGuardar
CREATE OR ALTER PROCEDURE [dbo].[spCompanyGuardar]
    @p_id INT = NULL,
    @p_code NVARCHAR(50),
    @p_business_name NVARCHAR(255),
    @p_trade_name NVARCHAR(255) = NULL,
    @p_document_type NVARCHAR(20) = 'NIT',
    @p_document_number NVARCHAR(50),
    @p_verification_digit NVARCHAR(2) = NULL,
    @p_address NVARCHAR(255) = NULL,
    @p_city NVARCHAR(100) = NULL,
    @p_state NVARCHAR(100) = NULL,
    @p_country NVARCHAR(100) = 'Colombia',
    @p_phone NVARCHAR(50) = NULL,
    @p_email NVARCHAR(150) = NULL,
    @p_legal_rep NVARCHAR(255) = NULL,
    @p_tax_regime NVARCHAR(100) = NULL,
    @p_fiscal_resp NVARCHAR(255) = NULL,
    @p_ciiu NVARCHAR(20) = NULL,
    @p_is_active BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[Company] (
            [code], [businessName], [tradeName], [documentType], [documentNumber],
            [verificationDigit], [address], [city], [state], [country], [phone], [email],
            [legalRepresentative], [taxRegime], [fiscalResponsibilities],
            [economicActivityCode], [isActive], [createdAt], [updatedAt]
        ) VALUES (
            @p_code, @p_business_name, @p_trade_name, ISNULL(@p_document_type, 'NIT'), @p_document_number,
            @p_verification_digit, @p_address, @p_city, @p_state, ISNULL(@p_country, 'Colombia'), @p_phone, @p_email,
            @p_legal_rep, @p_tax_regime, @p_fiscal_resp,
            @p_ciiu, ISNULL(@p_is_active, 1), GETDATE(), GETDATE()
        );
    END
    ELSE
    BEGIN
        UPDATE [dbo].[Company]
        SET 
            [code] = @p_code,
            [businessName] = @p_business_name,
            [tradeName] = @p_trade_name,
            [documentType] = ISNULL(@p_document_type, 'NIT'),
            [documentNumber] = @p_document_number,
            [verificationDigit] = @p_verification_digit,
            [address] = @p_address,
            [city] = @p_city,
            [state] = @p_state,
            [country] = ISNULL(@p_country, 'Colombia'),
            [phone] = @p_phone,
            [email] = @p_email,
            [legalRepresentative] = @p_legal_rep,
            [taxRegime] = @p_tax_regime,
            [fiscalResponsibilities] = @p_fiscal_resp,
            [economicActivityCode] = @p_ciiu,
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
    END
END;
GO

-- 2. spPucGuardar
CREATE OR ALTER PROCEDURE [dbo].[spPucGuardar]
    @p_id INT = NULL,
    @p_code NVARCHAR(30),
    @p_name NVARCHAR(255),
    @p_level INT,
    @p_nature NVARCHAR(10),
    @p_allows_movement BIT = 0,
    @p_requires_third BIT = 0,
    @p_requires_cc BIT = 0,
    @p_parent_id INT = NULL,
    @p_is_active BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_clean_code NVARCHAR(30) = RTRIM(LTRIM(@p_code));
    DECLARE @v_parent_id INT = @p_parent_id;

    IF @v_parent_id IS NULL AND LEN(@v_clean_code) > 1
    BEGIN
        IF LEN(@v_clean_code) = 2
            SELECT @v_parent_id = [id] FROM [dbo].[Account] WHERE [code] = SUBSTRING(@v_clean_code, 1, 1);
        ELSE IF LEN(@v_clean_code) = 4
            SELECT @v_parent_id = [id] FROM [dbo].[Account] WHERE [code] = SUBSTRING(@v_clean_code, 1, 2);
        ELSE IF LEN(@v_clean_code) = 6
            SELECT @v_parent_id = [id] FROM [dbo].[Account] WHERE [code] = SUBSTRING(@v_clean_code, 1, 4);
        ELSE IF LEN(@v_clean_code) >= 8
            SELECT @v_parent_id = [id] FROM [dbo].[Account] WHERE [code] = SUBSTRING(@v_clean_code, 1, 6);
    END

    IF @v_parent_id IS NOT NULL
        UPDATE [dbo].[Account] SET [allowsMovement] = 0 WHERE [id] = @v_parent_id;

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[Account] (
            [code], [name], [level], [nature], [allowsMovement],
            [requiresThirdParty], [requiresCostCenter], [parentId], [isActive],
            [createdAt], [updatedAt]
        ) VALUES (
            @v_clean_code, RTRIM(LTRIM(@p_name)), @p_level, UPPER(RTRIM(LTRIM(@p_nature))), ISNULL(@p_allows_movement, 0),
            ISNULL(@p_requires_third, 0), ISNULL(@p_requires_cc, 0), @v_parent_id, ISNULL(@p_is_active, 1),
            GETDATE(), GETDATE()
        );
    END
    ELSE
    BEGIN
        UPDATE [dbo].[Account]
        SET 
            [code] = @v_clean_code,
            [name] = RTRIM(LTRIM(@p_name)),
            [level] = @p_level,
            [nature] = UPPER(RTRIM(LTRIM(@p_nature))),
            [allowsMovement] = ISNULL(@p_allows_movement, [allowsMovement]),
            [requiresThirdParty] = ISNULL(@p_requires_third, [requiresThirdParty]),
            [requiresCostCenter] = ISNULL(@p_requires_cc, [requiresCostCenter]),
            [parentId] = @v_parent_id,
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
    END
END;
GO

-- 3. spThirdPartyGuardar
CREATE OR ALTER PROCEDURE [dbo].[spThirdPartyGuardar]
    @p_id INT = NULL,
    @p_document_type NVARCHAR(20) = 'NIT',
    @p_document_number NVARCHAR(50),
    @p_verification_digit NVARCHAR(2) = NULL,
    @p_business_name NVARCHAR(255) = NULL,
    @p_first_name NVARCHAR(100) = NULL,
    @p_second_name NVARCHAR(100) = NULL,
    @p_first_last_name NVARCHAR(100) = NULL,
    @p_second_last_name NVARCHAR(100) = NULL,
    @p_person_type NVARCHAR(20) = 'JURIDICA',
    @p_address NVARCHAR(255) = NULL,
    @p_city NVARCHAR(100) = NULL,
    @p_state NVARCHAR(100) = NULL,
    @p_country NVARCHAR(100) = 'Colombia',
    @p_phone NVARCHAR(50) = NULL,
    @p_email NVARCHAR(150) = NULL,
    @p_is_customer BIT = 0,
    @p_is_supplier BIT = 0,
    @p_is_employee BIT = 0,
    @p_is_partner BIT = 0,
    @p_is_other BIT = 0,
    @p_tax_regime NVARCHAR(100) = NULL,
    @p_fiscal_resp NVARCHAR(255) = NULL,
    @p_is_active BIT = 1,
    @p_trade_name NVARCHAR(255) = NULL,
    @p_billing_email NVARCHAR(150) = NULL,
    @p_postal_code NVARCHAR(20) = NULL,
    @p_municipality_code NVARCHAR(20) = NULL,
    @p_department_code NVARCHAR(10) = NULL,
    @p_country_code NVARCHAR(10) = 'CO',
    @p_ciiu_code NVARCHAR(20) = NULL,
    @p_mercantile_registration NVARCHAR(50) = NULL,
    @p_mobile_phone NVARCHAR(50) = NULL,
    @p_taxpayer_type NVARCHAR(10) = '1',
    @p_out_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_full_name NVARCHAR(255);
    IF UPPER(@p_person_type) = 'JURIDICA' OR (@p_business_name IS NOT NULL AND RTRIM(LTRIM(@p_business_name)) <> '')
        SET @v_full_name = RTRIM(LTRIM(@p_business_name));
    ELSE
        SET @v_full_name = RTRIM(LTRIM(CONCAT(
            ISNULL(@p_first_name, ''), ' ',
            ISNULL(@p_second_name, ''), ' ',
            ISNULL(@p_first_last_name, ''), ' ',
            ISNULL(@p_second_last_name, '')
        )));

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[ThirdParty] (
            [documentType], [documentNumber], [verificationDigit], [businessName],
            [firstName], [secondName], [firstLastName], [secondLastName],
            [fullName], [personType], [address], [city], [state], [country], [phone], [email],
            [isCustomer], [isSupplier], [isEmployee], [isPartner], [isOther],
            [taxRegime], [fiscalResponsibilities], [isActive],
            [tradeName], [billingEmail], [postalCode], [municipalityCode], [departmentCode],
            [countryCode], [ciiuCode], [mercantileRegistration], [mobilePhone], [taxpayerType],
            [createdAt], [updatedAt]
        ) VALUES (
            ISNULL(@p_document_type, 'NIT'), RTRIM(LTRIM(@p_document_number)), @p_verification_digit, @p_business_name,
            @p_first_name, @p_second_name, @p_first_last_name, @p_second_last_name,
            @v_full_name, ISNULL(@p_person_type, 'JURIDICA'), @p_address, @p_city, @p_state, ISNULL(@p_country, 'Colombia'), @p_phone, @p_email,
            ISNULL(@p_is_customer, 0), ISNULL(@p_is_supplier, 0), ISNULL(@p_is_employee, 0),
            ISNULL(@p_is_partner, 0), ISNULL(@p_is_other, 0),
            @p_tax_regime, @p_fiscal_resp, ISNULL(@p_is_active, 1),
            @p_trade_name, COALESCE(NULLIF(RTRIM(LTRIM(@p_billing_email)), ''), @p_email), @p_postal_code, @p_municipality_code, @p_department_code,
            ISNULL(NULLIF(RTRIM(LTRIM(@p_country_code)), ''), 'CO'), @p_ciiu_code, @p_mercantile_registration, @p_mobile_phone, ISNULL(NULLIF(RTRIM(LTRIM(@p_taxpayer_type)), ''), '1'),
            GETDATE(), GETDATE()
        );
        SET @p_out_id = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE [dbo].[ThirdParty]
        SET 
            [documentType] = ISNULL(@p_document_type, 'NIT'),
            [documentNumber] = RTRIM(LTRIM(@p_document_number)),
            [verificationDigit] = @p_verification_digit,
            [businessName] = @p_business_name,
            [firstName] = @p_first_name,
            [secondName] = @p_second_name,
            [firstLastName] = @p_first_last_name,
            [secondLastName] = @p_second_last_name,
            [fullName] = @v_full_name,
            [personType] = ISNULL(@p_person_type, 'JURIDICA'),
            [address] = @p_address,
            [city] = @p_city,
            [state] = @p_state,
            [country] = ISNULL(@p_country, 'Colombia'),
            [phone] = @p_phone,
            [email] = @p_email,
            [isCustomer] = ISNULL(@p_is_customer, [isCustomer]),
            [isSupplier] = ISNULL(@p_is_supplier, [isSupplier]),
            [isEmployee] = ISNULL(@p_is_employee, [isEmployee]),
            [isPartner] = ISNULL(@p_is_partner, [isPartner]),
            [isOther] = ISNULL(@p_is_other, [isOther]),
            [taxRegime] = @p_tax_regime,
            [fiscalResponsibilities] = @p_fiscal_resp,
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [tradeName] = @p_trade_name,
            [billingEmail] = COALESCE(NULLIF(RTRIM(LTRIM(@p_billing_email)), ''), @p_email),
            [postalCode] = @p_postal_code,
            [municipalityCode] = @p_municipality_code,
            [departmentCode] = @p_department_code,
            [countryCode] = ISNULL(NULLIF(RTRIM(LTRIM(@p_country_code)), ''), 'CO'),
            [ciiuCode] = @p_ciiu_code,
            [mercantileRegistration] = @p_mercantile_registration,
            [mobilePhone] = @p_mobile_phone,
            [taxpayerType] = ISNULL(NULLIF(RTRIM(LTRIM(@p_taxpayer_type)), ''), '1'),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
        SET @p_out_id = @p_id;
    END
END;
GO

-- 3b. spThirdPartySubdivisionGuardar
CREATE OR ALTER PROCEDURE [dbo].[spThirdPartySubdivisionGuardar]
    @p_id INT = NULL,
    @p_third_party_id INT,
    @p_subdivision_type NVARCHAR(20),
    @p_code NVARCHAR(50),
    @p_name NVARCHAR(255),
    @p_commercial_name NVARCHAR(255) = NULL,
    @p_branch_address NVARCHAR(255) = NULL,
    @p_city NVARCHAR(100) = NULL,
    @p_municipality_code NVARCHAR(20) = NULL,
    @p_phone NVARCHAR(50) = NULL,
    @p_contact_name NVARCHAR(150) = NULL,
    @p_billing_email NVARCHAR(150) = NULL,
    @p_payment_term_code NVARCHAR(50) = NULL,
    @p_payment_days INT = 0,
    @p_credit_limit DECIMAL(18, 4) = 0,
    @p_account_id INT = NULL,
    @p_apply_retefuente BIT = 1,
    @p_apply_reteica BIT = 0,
    @p_apply_reteiva BIT = 0,
    @p_price_list NVARCHAR(50) = NULL,
    @p_notes NVARCHAR(MAX) = NULL,
    @p_is_active BIT = 1,
    @p_out_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_type NVARCHAR(20) = UPPER(RTRIM(LTRIM(@p_subdivision_type)));
    DECLARE @v_code NVARCHAR(50) = RTRIM(LTRIM(@p_code));

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        SELECT @p_id = [id] FROM [dbo].[ThirdPartySubdivision]
        WHERE [thirdPartyId] = @p_third_party_id AND [subdivisionType] = @v_type AND [code] = @v_code;
    END

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[ThirdPartySubdivision] (
            [thirdPartyId], [subdivisionType], [code], [name], [commercialName],
            [branchAddress], [city], [municipalityCode], [phone], [contactName],
            [billingEmail], [paymentTermCode], [paymentDays], [creditLimit], [accountId],
            [applyRetefuente], [applyReteica], [applyReteiva], [priceList], [notes],
            [isActive], [createdAt], [updatedAt]
        ) VALUES (
            @p_third_party_id, @v_type, @v_code, RTRIM(LTRIM(@p_name)), @p_commercial_name,
            @p_branch_address, @p_city, @p_municipality_code, @p_phone, @p_contact_name,
            @p_billing_email, @p_payment_term_code, ISNULL(@p_payment_days, 0), ISNULL(@p_credit_limit, 0), @p_account_id,
            ISNULL(@p_apply_retefuente, 1), ISNULL(@p_apply_reteica, 0), ISNULL(@p_apply_reteiva, 0), @p_price_list, @p_notes,
            ISNULL(@p_is_active, 1), GETDATE(), GETDATE()
        );
        SET @p_out_id = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE [dbo].[ThirdPartySubdivision]
        SET
            [subdivisionType] = @v_type,
            [code] = @v_code,
            [name] = RTRIM(LTRIM(@p_name)),
            [commercialName] = @p_commercial_name,
            [branchAddress] = @p_branch_address,
            [city] = @p_city,
            [municipalityCode] = @p_municipality_code,
            [phone] = @p_phone,
            [contactName] = @p_contact_name,
            [billingEmail] = @p_billing_email,
            [paymentTermCode] = @p_payment_term_code,
            [paymentDays] = ISNULL(@p_payment_days, 0),
            [creditLimit] = ISNULL(@p_credit_limit, 0),
            [accountId] = @p_account_id,
            [applyRetefuente] = ISNULL(@p_apply_retefuente, 1),
            [applyReteica] = ISNULL(@p_apply_reteica, 0),
            [applyReteiva] = ISNULL(@p_apply_reteiva, 0),
            [priceList] = @p_price_list,
            [notes] = @p_notes,
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
        SET @p_out_id = @p_id;
    END

    UPDATE [dbo].[ThirdParty]
    SET
        [isCustomer] = CASE WHEN EXISTS (SELECT 1 FROM [dbo].[ThirdPartySubdivision] s WHERE s.[thirdPartyId] = @p_third_party_id AND s.[subdivisionType] = 'CUSTOMER' AND s.[isActive] = 1) THEN 1 ELSE 0 END,
        [isSupplier] = CASE WHEN EXISTS (SELECT 1 FROM [dbo].[ThirdPartySubdivision] s WHERE s.[thirdPartyId] = @p_third_party_id AND s.[subdivisionType] = 'SUPPLIER' AND s.[isActive] = 1) THEN 1 ELSE 0 END,
        [updatedAt] = GETDATE()
    WHERE [id] = @p_third_party_id;
END;
GO

-- 3c. spThirdPartySubdivisionEliminar
CREATE OR ALTER PROCEDURE [dbo].[spThirdPartySubdivisionEliminar]
    @p_id INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_tp_id INT;
    SELECT @v_tp_id = [thirdPartyId] FROM [dbo].[ThirdPartySubdivision] WHERE [id] = @p_id;
    DELETE FROM [dbo].[ThirdPartySubdivision] WHERE [id] = @p_id;

    IF @v_tp_id IS NOT NULL
    BEGIN
        UPDATE [dbo].[ThirdParty]
        SET
            [isCustomer] = CASE WHEN EXISTS (SELECT 1 FROM [dbo].[ThirdPartySubdivision] s WHERE s.[thirdPartyId] = @v_tp_id AND s.[subdivisionType] = 'CUSTOMER' AND s.[isActive] = 1) THEN 1 ELSE 0 END,
            [isSupplier] = CASE WHEN EXISTS (SELECT 1 FROM [dbo].[ThirdPartySubdivision] s WHERE s.[thirdPartyId] = @v_tp_id AND s.[subdivisionType] = 'SUPPLIER' AND s.[isActive] = 1) THEN 1 ELSE 0 END,
            [updatedAt] = GETDATE()
        WHERE [id] = @v_tp_id;
    END
END;
GO

-- 3d. spCatalogParameterGuardar
CREATE OR ALTER PROCEDURE [dbo].[spCatalogParameterGuardar]
    @p_id INT = NULL,
    @p_category NVARCHAR(80),
    @p_code NVARCHAR(60),
    @p_name NVARCHAR(255),
    @p_dian_code NVARCHAR(40) = NULL,
    @p_description NVARCHAR(MAX) = NULL,
    @p_extra_json NVARCHAR(MAX) = NULL,
    @p_sort_order INT = 0,
    @p_is_active BIT = 1,
    @p_out_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_cat NVARCHAR(80) = UPPER(RTRIM(LTRIM(@p_category)));
    DECLARE @v_code NVARCHAR(60) = RTRIM(LTRIM(@p_code));

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        SELECT @p_id = [id] FROM [dbo].[AccountingCatalogParameter] WHERE [category] = @v_cat AND [code] = @v_code;
    END

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[AccountingCatalogParameter] (
            [category], [code], [name], [dianCode], [description], [extraJson], [sortOrder], [isActive], [createdAt], [updatedAt]
        ) VALUES (
            @v_cat, @v_code, RTRIM(LTRIM(@p_name)), NULLIF(RTRIM(LTRIM(@p_dian_code)), ''), @p_description, @p_extra_json,
            ISNULL(@p_sort_order, 0), ISNULL(@p_is_active, 1), GETDATE(), GETDATE()
        );
        SET @p_out_id = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE [dbo].[AccountingCatalogParameter]
        SET
            [category] = @v_cat,
            [code] = @v_code,
            [name] = RTRIM(LTRIM(@p_name)),
            [dianCode] = NULLIF(RTRIM(LTRIM(@p_dian_code)), ''),
            [description] = @p_description,
            [extraJson] = @p_extra_json,
            [sortOrder] = ISNULL(@p_sort_order, 0),
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
        SET @p_out_id = @p_id;
    END
END;
GO

-- 4. spTraceabilityLog
CREATE OR ALTER PROCEDURE [dbo].[spTraceabilityLog]
    @p_code NVARCHAR(100),
    @p_user_id INT = NULL,
    @p_origin NVARCHAR(50) = 'WEB',
    @p_module NVARCHAR(100),
    @p_screen NVARCHAR(100) = NULL,
    @p_action NVARCHAR(100),
    @p_process NVARCHAR(150) = NULL,
    @p_event_type NVARCHAR(50),
    @p_step_name NVARCHAR(150),
    @p_sp_name NVARCHAR(150) = NULL,
    @p_endpoint NVARCHAR(255) = NULL,
    @p_duration_ms INT = 0,
    @p_status NVARCHAR(50) = 'SUCCESS',
    @p_input_data NVARCHAR(MAX) = NULL,
    @p_output_data NVARCHAR(MAX) = NULL,
    @p_tech_message NVARCHAR(MAX) = NULL,
    @p_functional_message NVARCHAR(MAX) = NULL,
    @p_stack_trace NVARCHAR(MAX) = NULL,
    @p_affected_id NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO [dbo].[TraceabilityLog] (
        [code], [userId], [origin], [module], [screen], [action], [process],
        [eventType], [stepName], [spName], [endpoint], [durationMs],
        [status], [inputData], [outputData], [techMessage], [functionalMessage],
        [stackTrace], [affectedId], [createdAt]
    ) VALUES (
        @p_code, @p_user_id, ISNULL(@p_origin, 'WEB'), @p_module, @p_screen, @p_action, @p_process,
        @p_event_type, @p_step_name, @p_sp_name, @p_endpoint, ISNULL(@p_duration_ms, 0),
        ISNULL(@p_status, 'SUCCESS'), @p_input_data, @p_output_data, @p_tech_message, @p_functional_message,
        @p_stack_trace, @p_affected_id, GETDATE()
    );
END;
GO

CREATE OR ALTER PROCEDURE [dbo].[spConsecutiveGuardar]
    @p_id INT = NULL,
    @p_doc_type_id INT,
    @p_prefix NVARCHAR(20) = NULL,
    @p_current_number INT = 1,
    @p_initial_number INT = 1,
    @p_final_number INT = NULL,
    @p_fiscal_year INT,
    @p_is_active BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[Consecutive] (
            [documentTypeId], [prefix], [currentNumber], [initialNumber],
            [finalNumber], [fiscalYear], [isActive], [createdAt], [updatedAt]
        ) VALUES (
            @p_doc_type_id, @p_prefix, ISNULL(@p_current_number, 1), ISNULL(@p_initial_number, 1),
            @p_final_number, @p_fiscal_year, ISNULL(@p_is_active, 1),
            GETDATE(), GETDATE()
        );
    END
    ELSE
    BEGIN
        UPDATE [dbo].[Consecutive]
        SET
            [documentTypeId] = @p_doc_type_id,
            [prefix] = @p_prefix,
            [currentNumber] = ISNULL(@p_current_number, [currentNumber]),
            [initialNumber] = ISNULL(@p_initial_number, [initialNumber]),
            [finalNumber] = @p_final_number,
            [fiscalYear] = @p_fiscal_year,
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
    END
END;
GO

GO

-- --- OBJETO T-SQL: 04_Accounting_Core_SPs.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS Y FUNCIONES T-SQL DE CONTABILIDAD (SQL SERVER)
-- Archivo: SQL/SqlServer/04_Accounting_Core_SPs.sql
-- ============================================================================

-- 1. spComprobanteGuardar
CREATE OR ALTER PROCEDURE [dbo].[spComprobanteGuardar]
    @p_id INT = NULL,
    @p_company_id INT,
    @p_document_type_id INT,
    @p_entry_number NVARCHAR(50) = NULL,
    @p_entry_date DATETIME2,
    @p_third_party_id INT = NULL,
    @p_concept NVARCHAR(255),
    @p_observation NVARCHAR(MAX) = NULL,
    @p_items NVARCHAR(MAX) = NULL, -- JSON
    @p_user_id INT = 1,
    @p_created_id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_journal_id INT;
    DECLARE @v_fiscal_year INT = YEAR(@p_entry_date);
    DECLARE @v_doc_prefix NVARCHAR(10);
    DECLARE @v_curr_number INT;
    DECLARE @v_final_entry_number NVARCHAR(50);
    DECLARE @v_status NVARCHAR(20) = 'DRAFT';
    DECLARE @v_total_debit DECIMAL(18,4) = 0;
    DECLARE @v_total_credit DECIMAL(18,4) = 0;

    -- Calcular totales del JSON
    IF @p_items IS NOT NULL AND ISJSON(@p_items) = 1
    BEGIN
        SELECT 
            @v_total_debit = ISNULL(SUM(CAST(JSON_VALUE(value, '$.debit') AS DECIMAL(18,4))), 0),
            @v_total_credit = ISNULL(SUM(CAST(JSON_VALUE(value, '$.credit') AS DECIMAL(18,4))), 0)
        FROM OPENJSON(@p_items);
    END

    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        SELECT @v_doc_prefix = [prefix] FROM [dbo].[DocumentType] WHERE [id] = @p_document_type_id;

        SELECT @v_curr_number = [currentNumber] 
        FROM [dbo].[Consecutive] 
        WHERE [documentTypeId] = @p_document_type_id AND [fiscalYear] = @v_fiscal_year;

        IF @v_curr_number IS NULL
        BEGIN
            SET @v_curr_number = 1;
            INSERT INTO [dbo].[Consecutive] ([documentTypeId], [prefix], [currentNumber], [initialNumber], [fiscalYear], [isActive])
            VALUES (@p_document_type_id, @v_doc_prefix, 2, 1, @v_fiscal_year, 1);
        END
        ELSE
        BEGIN
            UPDATE [dbo].[Consecutive] 
            SET [currentNumber] = [currentNumber] + 1 
            WHERE [documentTypeId] = @p_document_type_id AND [fiscalYear] = @v_fiscal_year;
        END

        SET @v_final_entry_number = ISNULL(@p_entry_number, CONCAT(ISNULL(@v_doc_prefix, 'DOC'), '-', @v_fiscal_year, '-', RIGHT('000000' + CAST(@v_curr_number AS VARCHAR(6)), 6)));

        INSERT INTO [dbo].[JournalEntry] (
            [companyId], [documentTypeId], [consecutiveNumber], [entryNumber],
            [entryDate], [thirdPartyId], [concept], [observation],
            [totalDebit], [totalCredit], [status], [createdById],
            [createdAt], [updatedAt]
        ) VALUES (
            @p_company_id, @p_document_type_id, @v_curr_number, @v_final_entry_number,
            @p_entry_date, @p_third_party_id, @p_concept, @p_observation,
            @v_total_debit, @v_total_credit, @v_status, @p_user_id,
            GETDATE(), GETDATE()
        );

        SET @v_journal_id = SCOPE_IDENTITY();
        SET @p_created_id = @v_journal_id;
    END
    ELSE
    BEGIN
        SET @v_journal_id = @p_id;
        SET @p_created_id = @p_id;

        SELECT @v_status = [status] FROM [dbo].[JournalEntry] WHERE [id] = @v_journal_id;
        IF @v_status = 'POSTED'
        BEGIN
            RAISERROR('❌ Comprobante ya Contabilizado: No se puede editar un comprobante en estado POSTED.', 16, 1);
            RETURN;
        END

        UPDATE [dbo].[JournalEntry]
        SET 
            [companyId] = @p_company_id,
            [documentTypeId] = @p_document_type_id,
            [entryDate] = @p_entry_date,
            [thirdPartyId] = @p_third_party_id,
            [concept] = @p_concept,
            [observation] = @p_observation,
            [totalDebit] = @v_total_debit,
            [totalCredit] = @v_total_credit,
            [updatedAt] = GETDATE()
        WHERE [id] = @v_journal_id;

        DELETE FROM [dbo].[JournalEntryItem] WHERE [journalEntryId] = @v_journal_id;
    END

    -- Insertar líneas del JSON
    IF @p_items IS NOT NULL AND ISJSON(@p_items) = 1
    BEGIN
        INSERT INTO [dbo].[JournalEntryItem] (
            [journalEntryId], [accountId], [thirdPartyId], [costCenterId],
            [debit], [credit], [baseAmount], [description], [documentReference],
            [createdAt], [updatedAt]
        )
        SELECT 
            @v_journal_id,
            CAST(JSON_VALUE(value, '$.accountId') AS INT),
            NULLIF(CAST(JSON_VALUE(value, '$.thirdPartyId') AS INT), 0),
            NULLIF(CAST(JSON_VALUE(value, '$.costCenterId') AS INT), 0),
            ISNULL(CAST(JSON_VALUE(value, '$.debit') AS DECIMAL(18,4)), 0),
            ISNULL(CAST(JSON_VALUE(value, '$.credit') AS DECIMAL(18,4)), 0),
            ISNULL(CAST(JSON_VALUE(value, '$.baseAmount') AS DECIMAL(18,4)), 0),
            JSON_VALUE(value, '$.description'),
            JSON_VALUE(value, '$.documentReference'),
            GETDATE(),
            GETDATE()
        FROM OPENJSON(@p_items);
    END
END;
GO

-- 2. spComprobanteContabilizar
CREATE OR ALTER PROCEDURE [dbo].[spComprobanteContabilizar]
    @p_journal_id INT,
    @p_user_id INT = 1
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_status NVARCHAR(20);
    DECLARE @v_entry_number NVARCHAR(50);
    DECLARE @v_entry_date DATETIME2;
    DECLARE @v_year INT;
    DECLARE @v_month INT;
    DECLARE @v_total_debit DECIMAL(18,4);
    DECLARE @v_total_credit DECIMAL(18,4);
    DECLARE @v_line_count INT;
    DECLARE @v_period_status NVARCHAR(20);

    SELECT 
        @v_status = [status],
        @v_entry_number = [entryNumber],
        @v_entry_date = [entryDate]
    FROM [dbo].[JournalEntry] WHERE [id] = @p_journal_id;

    IF @v_status IS NULL
    BEGIN
        RAISERROR('❌ Error: El comprobante no existe.', 16, 1);
        RETURN;
    END

    IF @v_status = 'POSTED'
    BEGIN
        RAISERROR('⚠️ Advertencia: El comprobante ya se encuentra contabilizado.', 16, 1);
        RETURN;
    END

    -- Validar período
    SET @v_year = YEAR(@v_entry_date);
    SET @v_month = MONTH(@v_entry_date);
    SELECT @v_period_status = [status] FROM [dbo].[FiscalPeriod] WHERE [year] = @v_year AND [month] = @v_month;
    IF @v_period_status = 'CLOSED'
    BEGIN
        RAISERROR('❌ Período Cerrado: El período contable se encuentra cerrado.', 16, 1);
        RETURN;
    END

    -- Calcular totales
    SELECT 
        @v_line_count = COUNT(*),
        @v_total_debit = ISNULL(SUM([debit]), 0),
        @v_total_credit = ISNULL(SUM([credit]), 0)
    FROM [dbo].[JournalEntryItem]
    WHERE [journalEntryId] = @p_journal_id;

    IF @v_line_count < 2
    BEGIN
        RAISERROR('❌ Asientos Insuficientes: Se requieren al menos 2 asientos para cumplir partida doble.', 16, 1);
        RETURN;
    END

    -- Validar Partida Doble
    IF ABS(@v_total_debit - @v_total_credit) > 0.0001
    BEGIN
        DECLARE @errMsg NVARCHAR(255) = CONCAT('❌ Descuadre Contable: Total Débitos (', @v_total_debit, ') != Total Créditos (', @v_total_credit, ')');
        RAISERROR(@errMsg, 16, 1);
        RETURN;
    END

    -- Validar cuentas de movimiento
    IF EXISTS (
        SELECT 1 FROM [dbo].[JournalEntryItem] ji
        INNER JOIN [dbo].[Account] a ON ji.[accountId] = a.[id]
        WHERE ji.[journalEntryId] = @p_journal_id AND a.[allowsMovement] = 0
    )
    BEGIN
        RAISERROR('❌ Cuenta Inválida: Una o más cuentas no permiten movimiento directo por ser cuentas padre.', 16, 1);
        RETURN;
    END

    -- Validar exigencia de tercero
    IF EXISTS (
        SELECT 1 FROM [dbo].[JournalEntryItem] ji
        INNER JOIN [dbo].[Account] a ON ji.[accountId] = a.[id]
        WHERE ji.[journalEntryId] = @p_journal_id AND a.[requiresThirdParty] = 1 AND (ji.[thirdPartyId] IS NULL OR ji.[thirdPartyId] = 0)
    )
    BEGIN
        RAISERROR('❌ Exigencia de Tercero: Una o más cuentas requieren obligatoriamente un Tercero.', 16, 1);
        RETURN;
    END

    -- Asentar
    UPDATE [dbo].[JournalEntry]
    SET 
        [status] = 'POSTED',
        [totalDebit] = @v_total_debit,
        [totalCredit] = @v_total_credit,
        [postedAt] = GETDATE(),
        [updatedAt] = GETDATE()
    WHERE [id] = @p_journal_id;
END;
GO

GO

-- --- OBJETO T-SQL: 05_Treasury_Tables.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - DDL DE TABLAS DE TESORERÍA (SQL SERVER / T-SQL)
-- Archivo: SQL/SqlServer/05_Treasury_Tables.sql
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CashBox]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[CashBox] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [code] NVARCHAR(30) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [accountId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [responsibleUserId] INT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [currency] NVARCHAR(10) NOT NULL CONSTRAINT DF_CashBox_curr DEFAULT 'COP',
        [maxAmount] DECIMAL(18, 4) NULL CONSTRAINT DF_CashBox_max DEFAULT 0,
        [isActive] BIT NOT NULL CONSTRAINT DF_CashBox_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_CashBox_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_CashBox_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[TreasuryMovement]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[TreasuryMovement] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [movementType] NVARCHAR(30) NOT NULL,
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [consecutiveNumber] INT NOT NULL,
        [entryNumber] NVARCHAR(50) NOT NULL,
        [movementDate] DATETIME2 NOT NULL,
        [bankAccountId] INT NULL FOREIGN KEY REFERENCES [dbo].[BankAccount]([id]),
        [cashBoxId] INT NULL FOREIGN KEY REFERENCES [dbo].[CashBox]([id]),
        [targetBankAccountId] INT NULL FOREIGN KEY REFERENCES [dbo].[BankAccount]([id]),
        [targetCashBoxId] INT NULL FOREIGN KEY REFERENCES [dbo].[CashBox]([id]),
        [thirdPartyId] INT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [concept] NVARCHAR(255) NOT NULL,
        [paymentMethod] NVARCHAR(50) NOT NULL CONSTRAINT DF_TM_payMethod DEFAULT 'TRANSFERENCIA',
        [checkNumber] NVARCHAR(50) NULL,
        [totalAmount] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_TM_amount DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_TM_status DEFAULT 'POSTED',
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_TM_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_TM_updatedAt DEFAULT GETDATE()
    );
    CREATE NONCLUSTERED INDEX [IX_TreasuryMovement_date] ON [dbo].[TreasuryMovement]([movementDate]);
    CREATE NONCLUSTERED INDEX [IX_TreasuryMovement_type] ON [dbo].[TreasuryMovement]([movementType]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[BankReconciliation]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[BankReconciliation] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [bankAccountId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[BankAccount]([id]),
        [year] INT NOT NULL,
        [month] INT NOT NULL,
        [initialBalance] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_BR_initBal DEFAULT 0,
        [finalBankStatementBalance] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_BR_stmtBal DEFAULT 0,
        [bookBalance] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_BR_bookBal DEFAULT 0,
        [difference] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_BR_diff DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_BR_status DEFAULT 'DRAFT',
        [closedAt] DATETIME2 NULL,
        [closedById] INT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_BR_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_BR_updatedAt DEFAULT GETDATE(),
        CONSTRAINT [UQ_BankReconciliation_acct_ym] UNIQUE ([bankAccountId], [year], [month])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[BankReconciliationItem]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[BankReconciliationItem] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [bankReconciliationId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[BankReconciliation]([id]) ON DELETE CASCADE,
        [itemType] NVARCHAR(50) NOT NULL,
        [itemDate] DATETIME2 NOT NULL,
        [documentNumber] NVARCHAR(50) NULL,
        [description] NVARCHAR(255) NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL CONSTRAINT DF_BRI_amount DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_BRI_status DEFAULT 'PENDING',
        [journalEntryItemId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntryItem]([id]),
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_BRI_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_BRI_updatedAt DEFAULT GETDATE()
    );
END;

GO

-- --- OBJETO T-SQL: 06_Treasury_SPs.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS Y FUNCIONES T-SQL DE TESORERÍA (SQL SERVER)
-- Archivo: SQL/SqlServer/06_Treasury_SPs.sql
-- ============================================================================

-- 1. spCajaGuardar
CREATE OR ALTER PROCEDURE [dbo].[spCajaGuardar]
    @p_id INT = NULL,
    @p_company_id INT,
    @p_code NVARCHAR(30),
    @p_name NVARCHAR(150),
    @p_account_id INT,
    @p_responsible_user_id INT = NULL,
    @p_currency NVARCHAR(10) = 'COP',
    @p_max_amount DECIMAL(18, 4) = 0,
    @p_is_active BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    IF @p_id IS NULL OR @p_id = 0
    BEGIN
        INSERT INTO [dbo].[CashBox] (
            [companyId], [code], [name], [accountId], [responsibleUserId],
            [currency], [maxAmount], [isActive], [createdAt], [updatedAt]
        ) VALUES (
            @p_company_id, RTRIM(LTRIM(@p_code)), RTRIM(LTRIM(@p_name)), @p_account_id, @p_responsible_user_id,
            ISNULL(@p_currency, 'COP'), ISNULL(@p_max_amount, 0), ISNULL(@p_is_active, 1),
            GETDATE(), GETDATE()
        );
    END
    ELSE
    BEGIN
        UPDATE [dbo].[CashBox]
        SET 
            [companyId] = @p_company_id,
            [code] = RTRIM(LTRIM(@p_code)),
            [name] = RTRIM(LTRIM(@p_name)),
            [accountId] = @p_account_id,
            [responsibleUserId] = @p_responsible_user_id,
            [currency] = ISNULL(@p_currency, [currency]),
            [maxAmount] = ISNULL(@p_max_amount, [maxAmount]),
            [isActive] = ISNULL(@p_is_active, [isActive]),
            [updatedAt] = GETDATE()
        WHERE [id] = @p_id;
    END
END;
GO

-- 2. spTesoreriaIngresoCrear
CREATE OR ALTER PROCEDURE [dbo].[spTesoreriaIngresoCrear]
    @p_company_id INT,
    @p_movement_date DATETIME2,
    @p_bank_account_id INT = NULL,
    @p_cash_box_id INT = NULL,
    @p_third_party_id INT = NULL,
    @p_concept NVARCHAR(255),
    @p_payment_method NVARCHAR(50) = 'TRANSFERENCIA',
    @p_check_number NVARCHAR(50) = NULL,
    @p_total_amount DECIMAL(18, 4),
    @p_counterpart_account_id INT,
    @p_cost_center_id INT = NULL,
    @p_user_id INT = 1,
    @p_movement_id INT OUTPUT,
    @p_journal_id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_ci_doc_type_id INT;
    DECLARE @v_doc_prefix NVARCHAR(10);
    DECLARE @v_fiscal_year INT = YEAR(@p_movement_date);
    DECLARE @v_curr_number INT;
    DECLARE @v_entry_number NVARCHAR(50);
    DECLARE @v_debit_account_id INT;
    DECLARE @v_journal_id INT;
    DECLARE @v_mov_id INT;

    IF @p_total_amount <= 0
    BEGIN
        RAISERROR('❌ Error: El monto del ingreso debe ser mayor a cero.', 16, 1);
        RETURN;
    END

    -- Determinar cuenta Débito
    IF @p_bank_account_id IS NOT NULL AND @p_bank_account_id > 0
        SELECT @v_debit_account_id = [accountId] FROM [dbo].[BankAccount] WHERE [id] = @p_bank_account_id;
    ELSE IF @p_cash_box_id IS NOT NULL AND @p_cash_box_id > 0
        SELECT @v_debit_account_id = [accountId] FROM [dbo].[CashBox] WHERE [id] = @p_cash_box_id;

    IF @v_debit_account_id IS NULL
        SELECT TOP 1 @v_debit_account_id = [id] FROM [dbo].[Account] WHERE [code] = '110505';

    -- Consecutivo CI
    SELECT TOP 1 @v_ci_doc_type_id = [id], @v_doc_prefix = [prefix] FROM [dbo].[DocumentType] WHERE [code] = 'CI';
    IF @v_ci_doc_type_id IS NULL
        SELECT TOP 1 @v_ci_doc_type_id = [id], @v_doc_prefix = [prefix] FROM [dbo].[DocumentType] WHERE [code] = 'CC';

    SELECT @v_curr_number = [currentNumber] 
    FROM [dbo].[Consecutive] 
    WHERE [documentTypeId] = @v_ci_doc_type_id AND [fiscalYear] = @v_fiscal_year;

    IF @v_curr_number IS NULL
    BEGIN
        SET @v_curr_number = 1;
        INSERT INTO [dbo].[Consecutive] ([documentTypeId], [prefix], [currentNumber], [initialNumber], [fiscalYear], [isActive])
        VALUES (@v_ci_doc_type_id, @v_doc_prefix, 2, 1, @v_fiscal_year, 1);
    END
    ELSE
    BEGIN
        UPDATE [dbo].[Consecutive] 
        SET [currentNumber] = [currentNumber] + 1 
        WHERE [documentTypeId] = @v_ci_doc_type_id AND [fiscalYear] = @v_fiscal_year;
    END

    SET @v_entry_number = CONCAT(ISNULL(@v_doc_prefix, 'CI'), '-', @v_fiscal_year, '-', RIGHT('000000' + CAST(@v_curr_number AS VARCHAR(6)), 6));

    -- Comprobante Contable
    INSERT INTO [dbo].[JournalEntry] (
        [companyId], [documentTypeId], [consecutiveNumber], [entryNumber],
        [entryDate], [thirdPartyId], [concept], [observation],
        [totalDebit], [totalCredit], [status], [createdById],
        [postedAt], [createdAt], [updatedAt]
    ) VALUES (
        @p_company_id, @v_ci_doc_type_id, @v_curr_number, @v_entry_number,
        @p_movement_date, @p_third_party_id, @p_concept,
        CONCAT('Recibo de Caja / Ingreso de Tesorería #', @v_entry_number),
        @p_total_amount, @p_total_amount, 'POSTED', @p_user_id,
        GETDATE(), GETDATE(), GETDATE()
    );
    SET @v_journal_id = SCOPE_IDENTITY();

    -- Débito Caja/Banco
    INSERT INTO [dbo].[JournalEntryItem] ([journalEntryId], [accountId], [thirdPartyId], [costCenterId], [debit], [credit], [baseAmount], [description], [documentReference], [createdAt], [updatedAt])
    VALUES (@v_journal_id, @v_debit_account_id, @p_third_party_id, @p_cost_center_id, @p_total_amount, 0, 0, CONCAT('Ingreso Tesorería - ', @p_concept), @v_entry_number, GETDATE(), GETDATE());

    -- Crédito Contrapartida
    INSERT INTO [dbo].[JournalEntryItem] ([journalEntryId], [accountId], [thirdPartyId], [costCenterId], [debit], [credit], [baseAmount], [description], [documentReference], [createdAt], [updatedAt])
    VALUES (@v_journal_id, @p_counterpart_account_id, @p_third_party_id, @p_cost_center_id, 0, @p_total_amount, 0, CONCAT('Contrapartida Ingreso - ', @p_concept), @v_entry_number, GETDATE(), GETDATE());

    -- Movimiento de Tesorería
    INSERT INTO [dbo].[TreasuryMovement] (
        [companyId], [movementType], [documentTypeId], [consecutiveNumber], [entryNumber],
        [movementDate], [bankAccountId], [cashBoxId], [thirdPartyId],
        [concept], [paymentMethod], [checkNumber], [totalAmount], [status],
        [journalEntryId], [createdById], [createdAt], [updatedAt]
    ) VALUES (
        @p_company_id, 'INGRESO', @v_ci_doc_type_id, @v_curr_number, @v_entry_number,
        @p_movement_date, @p_bank_account_id, @p_cash_box_id, @p_third_party_id,
        @p_concept, ISNULL(@p_payment_method, 'TRANSFERENCIA'), @p_check_number,
        @p_total_amount, 'POSTED', @v_journal_id, @p_user_id,
        GETDATE(), GETDATE()
    );
    SET @v_mov_id = SCOPE_IDENTITY();

    SET @p_movement_id = @v_mov_id;
    SET @p_journal_id = @v_journal_id;
END;
GO

GO

-- --- OBJETO T-SQL: 07_Receivables_Payables_Tables.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - TABLAS DDL PARA CARTERA Y PROVEEDORES (FASE 5)
-- MOTOR: SQL Server (T-SQL)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ReceivableInvoice]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ReceivableInvoice] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [thirdPartyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [consecutiveNumber] INT NOT NULL,
        [invoiceNumber] NVARCHAR(50) NOT NULL,
        [issueDate] DATETIME2 NOT NULL,
        [dueDate] DATETIME2 NOT NULL,
        [paymentTermDays] INT NOT NULL DEFAULT 0,
        [subtotal] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [taxAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [retentionAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [paidAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'POSTED',
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_ReceivableInvoice_doc_num] UNIQUE ([documentTypeId], [invoiceNumber])
    );
    CREATE INDEX [IX_ReceivableInvoice_thirdPartyId] ON [dbo].[ReceivableInvoice]([thirdPartyId]);
    CREATE INDEX [IX_ReceivableInvoice_issueDate] ON [dbo].[ReceivableInvoice]([issueDate]);
    CREATE INDEX [IX_ReceivableInvoice_dueDate] ON [dbo].[ReceivableInvoice]([dueDate]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ReceivableInstallment]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ReceivableInstallment] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [receivableInvoiceId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ReceivableInvoice]([id]) ON DELETE CASCADE,
        [installmentNumber] INT NOT NULL DEFAULT 1,
        [dueDate] DATETIME2 NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [paidAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'PENDING',
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX [IX_ReceivableInstallment_invoice] ON [dbo].[ReceivableInstallment]([receivableInvoiceId]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PayableInvoice]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[PayableInvoice] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [thirdPartyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [consecutiveNumber] INT NOT NULL,
        [invoiceNumber] NVARCHAR(50) NOT NULL,
        [internalNumber] NVARCHAR(50) NOT NULL,
        [issueDate] DATETIME2 NOT NULL,
        [dueDate] DATETIME2 NOT NULL,
        [paymentTermDays] INT NOT NULL DEFAULT 0,
        [subtotal] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [taxAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [retentionAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [paidAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'POSTED',
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_PayableInvoice_doc_internal] UNIQUE ([documentTypeId], [internalNumber])
    );
    CREATE INDEX [IX_PayableInvoice_thirdPartyId] ON [dbo].[PayableInvoice]([thirdPartyId]);
    CREATE INDEX [IX_PayableInvoice_dueDate] ON [dbo].[PayableInvoice]([dueDate]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PayableInstallment]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[PayableInstallment] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [payableInvoiceId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[PayableInvoice]([id]) ON DELETE CASCADE,
        [installmentNumber] INT NOT NULL DEFAULT 1,
        [dueDate] DATETIME2 NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [paidAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'PENDING',
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX [IX_PayableInstallment_invoice] ON [dbo].[PayableInstallment]([payableInvoiceId]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CreditDebitNote]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[CreditDebitNote] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [noteType] NVARCHAR(30) NOT NULL,
        [documentTypeId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[DocumentType]([id]),
        [consecutiveNumber] INT NOT NULL,
        [noteNumber] NVARCHAR(50) NOT NULL,
        [noteDate] DATETIME2 NOT NULL,
        [thirdPartyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [receivableInvoiceId] INT NULL FOREIGN KEY REFERENCES [dbo].[ReceivableInvoice]([id]),
        [payableInvoiceId] INT NULL FOREIGN KEY REFERENCES [dbo].[PayableInvoice]([id]),
        [concept] NVARCHAR(MAX) NOT NULL,
        [subtotal] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [taxAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [appliedAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'POSTED',
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_CreditDebitNote_doc_num] UNIQUE ([documentTypeId], [noteNumber])
    );
    CREATE INDEX [IX_CreditDebitNote_noteType] ON [dbo].[CreditDebitNote]([noteType]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[AdvancePayment]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[AdvancePayment] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [advanceType] NVARCHAR(20) NOT NULL,
        [thirdPartyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [treasuryMovementId] INT NULL FOREIGN KEY REFERENCES [dbo].[TreasuryMovement]([id]),
        [advanceDate] DATETIME2 NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [usedAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [balanceAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        [concept] NVARCHAR(MAX) NOT NULL,
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ReceivablePaymentAllocation]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ReceivablePaymentAllocation] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [receivableInvoiceId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ReceivableInvoice]([id]),
        [receivableInstallmentId] INT NULL FOREIGN KEY REFERENCES [dbo].[ReceivableInstallment]([id]),
        [treasuryMovementId] INT NULL FOREIGN KEY REFERENCES [dbo].[TreasuryMovement]([id]),
        [advancePaymentId] INT NULL FOREIGN KEY REFERENCES [dbo].[AdvancePayment]([id]),
        [creditDebitNoteId] INT NULL FOREIGN KEY REFERENCES [dbo].[CreditDebitNote]([id]),
        [allocationDate] DATETIME2 NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [discountAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [withholdingAdjustment] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PayablePaymentAllocation]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[PayablePaymentAllocation] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [payableInvoiceId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[PayableInvoice]([id]),
        [payableInstallmentId] INT NULL FOREIGN KEY REFERENCES [dbo].[PayableInstallment]([id]),
        [treasuryMovementId] INT NULL FOREIGN KEY REFERENCES [dbo].[TreasuryMovement]([id]),
        [advancePaymentId] INT NULL FOREIGN KEY REFERENCES [dbo].[AdvancePayment]([id]),
        [creditDebitNoteId] INT NULL FOREIGN KEY REFERENCES [dbo].[CreditDebitNote]([id]),
        [allocationDate] DATETIME2 NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [discountAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [observations] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

GO

-- --- OBJETO T-SQL: 08_Receivables_Payables_SPs.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS ALMACENADOS: CARTERA Y PROVEEDORES (FASE 5)
-- MOTOR: SQL Server (T-SQL)
-- ============================================================================

IF OBJECT_ID('dbo.spFacturaVentaCrear', 'P') IS NOT NULL DROP PROCEDURE dbo.spFacturaVentaCrear;
GO
CREATE PROCEDURE dbo.spFacturaVentaCrear
    @companyId INT,
    @thirdPartyId INT,
    @documentTypeId INT,
    @issueDate DATETIME2,
    @paymentTermDays INT = 0,
    @subtotal DECIMAL(18, 4),
    @taxAmount DECIMAL(18, 4) = 0,
    @retentionAmount DECIMAL(18, 4) = 0,
    @accountIncomeId INT,
    @accountReceivableId INT,
    @accountTaxId INT = NULL,
    @costCenterId INT = NULL,
    @createdById INT,
    @observations NVARCHAR(MAX) = NULL,
    @installmentsCount INT = 1,
    @invoiceId INT OUTPUT,
    @invoiceNumber NVARCHAR(50) OUTPUT,
    @journalEntryId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @year INT = YEAR(@issueDate);
    DECLARE @month INT = MONTH(@issueDate);
    DECLARE @periodStatus NVARCHAR(20);

    SELECT @periodStatus = [status] FROM dbo.[FiscalPeriod] WHERE [year] = @year AND [month] = @month;
    IF @periodStatus = 'CLOSED'
    BEGIN
        RAISERROR('No se puede emitir factura en un periodo fiscal cerrado', 16, 1);
        RETURN;
    END

    DECLARE @prefix NVARCHAR(10);
    DECLARE @consecutive INT;

    SELECT @prefix = [prefix], @consecutive = [currentNumber]
    FROM dbo.[Consecutive] WITH (UPDLOCK, HOLDLOCK)
    WHERE [documentTypeId] = @documentTypeId AND [fiscalYear] = @year;

    IF @consecutive IS NULL
    BEGIN
        SET @prefix = 'FV';
        SET @consecutive = 1;
        INSERT INTO dbo.[Consecutive]([documentTypeId], [prefix], [currentNumber], [initialNumber], [fiscalYear], [isActive])
        VALUES (@documentTypeId, @prefix, 2, 1, @year, 1);
    END
    ELSE
    BEGIN
        UPDATE dbo.[Consecutive] SET [currentNumber] = @consecutive + 1
        WHERE [documentTypeId] = @documentTypeId AND [fiscalYear] = @year;
    END

    SET @invoiceNumber = ISNULL(@prefix, 'FV') + '-' + CAST(@year AS NVARCHAR(10)) + '-' + RIGHT('000000' + CAST(@consecutive AS NVARCHAR(10)), 6);
    DECLARE @total DECIMAL(18, 4) = ISNULL(@subtotal, 0) + ISNULL(@taxAmount, 0) - ISNULL(@retentionAmount, 0);
    DECLARE @dueDate DATETIME2 = DATEADD(DAY, ISNULL(@paymentTermDays, 0), @issueDate);

    INSERT INTO dbo.[ReceivableInvoice](
        [companyId], [thirdPartyId], [documentTypeId], [consecutiveNumber], [invoiceNumber],
        [issueDate], [dueDate], [paymentTermDays], [subtotal], [taxAmount], [retentionAmount],
        [totalAmount], [paidAmount], [balanceAmount], [status], [createdById], [observations]
    ) VALUES (
        @companyId, @thirdPartyId, @documentTypeId, @consecutive, @invoiceNumber,
        @issueDate, @dueDate, ISNULL(@paymentTermDays, 0), @subtotal, ISNULL(@taxAmount, 0),
        ISNULL(@retentionAmount, 0), @total, 0, @total, 'POSTED', @createdById, @observations
    );
    SET @invoiceId = SCOPE_IDENTITY();

    -- Cuota
    INSERT INTO dbo.[ReceivableInstallment]([receivableInvoiceId], [installmentNumber], [dueDate], [amount], [paidAmount], [balanceAmount], [status])
    VALUES (@invoiceId, 1, @dueDate, @total, 0, @total, 'PENDING');

    -- Comprobante Contable FV
    INSERT INTO dbo.[JournalEntry](
        [companyId], [documentTypeId], [consecutiveNumber], [entryNumber], [entryDate],
        [thirdPartyId], [concept], [observation], [totalDebit], [totalCredit], [status], [createdById], [postedAt]
    ) VALUES (
        @companyId, @documentTypeId, @consecutive, @invoiceNumber, @issueDate,
        @thirdPartyId, 'Factura de Venta ' + @invoiceNumber, @observations,
        @total + ISNULL(@retentionAmount, 0), ISNULL(@subtotal, 0) + ISNULL(@taxAmount, 0),
        'POSTED', @createdById, SYSUTCDATETIME()
    );
    SET @journalEntryId = SCOPE_IDENTITY();

    -- Débito: Clientes
    INSERT INTO dbo.[JournalEntryItem]([journalEntryId], [accountId], [thirdPartyId], [costCenterId], [debit], [credit], [description], [documentReference])
    VALUES (@journalEntryId, @accountReceivableId, @thirdPartyId, @costCenterId, @total, 0, 'CxC Cliente Factura ' + @invoiceNumber, @invoiceNumber);

    -- Crédito: Ingreso
    INSERT INTO dbo.[JournalEntryItem]([journalEntryId], [accountId], [thirdPartyId], [costCenterId], [debit], [credit], [description], [documentReference])
    VALUES (@journalEntryId, @accountIncomeId, @thirdPartyId, @costCenterId, 0, @subtotal, 'Ingreso Factura ' + @invoiceNumber, @invoiceNumber);

    IF ISNULL(@taxAmount, 0) > 0 AND @accountTaxId IS NOT NULL
    BEGIN
        INSERT INTO dbo.[JournalEntryItem]([journalEntryId], [accountId], [thirdPartyId], [costCenterId], [debit], [credit], [description], [documentReference])
        VALUES (@journalEntryId, @accountTaxId, @thirdPartyId, @costCenterId, 0, @taxAmount, 'IVA Generado ' + @invoiceNumber, @invoiceNumber);
    END

    UPDATE dbo.[ReceivableInvoice] SET [journalEntryId] = @journalEntryId WHERE [id] = @invoiceId;
END;
GO

IF OBJECT_ID('dbo.spCarteraReciboCruzar', 'P') IS NOT NULL DROP PROCEDURE dbo.spCarteraReciboCruzar;
GO
CREATE PROCEDURE dbo.spCarteraReciboCruzar
    @receivableInvoiceId INT,
    @receivableInstallmentId INT = NULL,
    @treasuryMovementId INT = NULL,
    @advancePaymentId INT = NULL,
    @creditNoteId INT = NULL,
    @amount DECIMAL(18, 4),
    @discountAmount DECIMAL(18, 4) = 0,
    @withholdingAdjustment DECIMAL(18, 4) = 0,
    @observations NVARCHAR(MAX) = NULL,
    @allocationId INT OUTPUT,
    @newBalance DECIMAL(18, 4) OUTPUT,
    @invoiceStatus NVARCHAR(20) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @invBalance DECIMAL(18, 4);
    SELECT @invBalance = [balanceAmount] FROM dbo.[ReceivableInvoice] WITH (UPDLOCK) WHERE [id] = @receivableInvoiceId;

    DECLARE @totalApplied DECIMAL(18, 4) = ISNULL(@amount, 0) + ISNULL(@discountAmount, 0) + ISNULL(@withholdingAdjustment, 0);

    INSERT INTO dbo.[ReceivablePaymentAllocation](
        [receivableInvoiceId], [receivableInstallmentId], [treasuryMovementId],
        [advancePaymentId], [creditDebitNoteId], [allocationDate],
        [amount], [discountAmount], [withholdingAdjustment], [observations]
    ) VALUES (
        @receivableInvoiceId, @receivableInstallmentId, @treasuryMovementId,
        @advancePaymentId, @creditNoteId, SYSUTCDATETIME(),
        @amount, ISNULL(@discountAmount, 0), ISNULL(@withholdingAdjustment, 0), @observations
    );
    SET @allocationId = SCOPE_IDENTITY();

    SET @newBalance = @invBalance - @totalApplied;
    SET @invoiceStatus = CASE WHEN @newBalance <= 0 THEN 'PAID' ELSE 'PARTIAL' END;

    UPDATE dbo.[ReceivableInvoice]
    SET [paidAmount] = [paidAmount] + @totalApplied,
        [balanceAmount] = @newBalance,
        [status] = @invoiceStatus,
        [updatedAt] = SYSUTCDATETIME()
    WHERE [id] = @receivableInvoiceId;
END;
GO

GO

-- --- OBJETO T-SQL: 09_Fixed_Assets_Tables.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - TABLAS DDL PARA ACTIVOS FIJOS Y DEPRECIACIONES (FASE 6)
-- MOTOR: SQL Server (T-SQL)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FixedAssetCategory]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FixedAssetCategory] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(50) NOT NULL UNIQUE,
        [name] NVARCHAR(100) NOT NULL,
        [defaultUsefulLifeMonths] INT NOT NULL DEFAULT 60,
        [accountAssetId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [accountAccumDeprId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [accountExpenseDeprId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FixedAsset]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FixedAsset] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [categoryId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[FixedAssetCategory]([id]),
        [code] NVARCHAR(50) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [description] NVARCHAR(MAX) NULL,
        [serialNumber] NVARCHAR(100) NULL,
        [purchaseDate] DATETIME2 NOT NULL,
        [activationDate] DATETIME2 NOT NULL,
        [acquisitionCost] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [residualValue] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [usefulLifeMonths] INT NOT NULL DEFAULT 60,
        [depreciatedMonths] INT NOT NULL DEFAULT 0,
        [accumulatedDepreciation] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [netBookValue] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [monthlyDepreciation] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [costCenterId] INT NULL FOREIGN KEY REFERENCES [dbo].[CostCenter]([id]),
        [responsibleThirdPartyId] INT NULL FOREIGN KEY REFERENCES [dbo].[ThirdParty]([id]),
        [location] NVARCHAR(150) NULL,
        [status] NVARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX [IX_FixedAsset_categoryId] ON [dbo].[FixedAsset]([categoryId]);
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FixedAssetDepreciation]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FixedAssetDepreciation] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [fixedAssetId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[FixedAsset]([id]) ON DELETE CASCADE,
        [year] INT NOT NULL,
        [month] INT NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [accumulatedAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [netBookValue] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_FixedAssetDepreciation_period] UNIQUE ([fixedAssetId], [year], [month])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FixedAssetImprovement]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FixedAssetImprovement] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [fixedAssetId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[FixedAsset]([id]) ON DELETE CASCADE,
        [improvementDate] DATETIME2 NOT NULL,
        [description] NVARCHAR(MAX) NOT NULL,
        [amount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [additionalMonths] INT NOT NULL DEFAULT 0,
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[FixedAssetDisposal]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[FixedAssetDisposal] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [fixedAssetId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[FixedAsset]([id]) ON DELETE CASCADE,
        [disposalDate] DATETIME2 NOT NULL,
        [disposalType] NVARCHAR(30) NOT NULL,
        [salePrice] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [acquisitionCostAtDisposal] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [accumulatedDeprAtDisposal] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [netGainLoss] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [journalEntryId] INT NULL FOREIGN KEY REFERENCES [dbo].[JournalEntry]([id]),
        [reason] NVARCHAR(MAX) NOT NULL,
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

GO

-- --- OBJETO T-SQL: 10_Fixed_Assets_SPs.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - PROCEDIMIENTOS ALMACENADOS: ACTIVOS FIJOS (FASE 6)
-- MOTOR: SQL Server (T-SQL)
-- ============================================================================

IF OBJECT_ID('dbo.spActivoFijoCategoriaGuardar', 'P') IS NOT NULL DROP PROCEDURE dbo.spActivoFijoCategoriaGuardar;
GO
CREATE PROCEDURE dbo.spActivoFijoCategoriaGuardar
    @id INT = NULL,
    @code NVARCHAR(50),
    @name NVARCHAR(100),
    @defaultUsefulLifeMonths INT = 60,
    @accountAssetId INT,
    @accountAccumDeprId INT,
    @accountExpenseDeprId INT,
    @isActive BIT = 1,
    @outId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    IF @id IS NULL OR @id = 0
    BEGIN
        INSERT INTO dbo.[FixedAssetCategory]([code], [name], [defaultUsefulLifeMonths], [accountAssetId], [accountAccumDeprId], [accountExpenseDeprId], [isActive])
        VALUES (@code, @name, ISNULL(@defaultUsefulLifeMonths, 60), @accountAssetId, @accountAccumDeprId, @accountExpenseDeprId, ISNULL(@isActive, 1));
        SET @outId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE dbo.[FixedAssetCategory]
        SET [code] = @code, [name] = @name, [defaultUsefulLifeMonths] = ISNULL(@defaultUsefulLifeMonths, 60),
            [accountAssetId] = @accountAssetId, [accountAccumDeprId] = @accountAccumDeprId, [accountExpenseDeprId] = @accountExpenseDeprId,
            [isActive] = ISNULL(@isActive, 1), [updatedAt] = SYSUTCDATETIME()
        WHERE [id] = @id;
        SET @outId = @id;
    END
END;
GO

IF OBJECT_ID('dbo.spActivoFijoGuardar', 'P') IS NOT NULL DROP PROCEDURE dbo.spActivoFijoGuardar;
GO
CREATE PROCEDURE dbo.spActivoFijoGuardar
    @id INT = NULL,
    @companyId INT,
    @categoryId INT,
    @code NVARCHAR(50),
    @name NVARCHAR(150),
    @description NVARCHAR(MAX) = NULL,
    @serialNumber NVARCHAR(100) = NULL,
    @purchaseDate DATETIME2,
    @activationDate DATETIME2,
    @acquisitionCost DECIMAL(18, 4),
    @residualValue DECIMAL(18, 4) = 0,
    @usefulLifeMonths INT = 60,
    @costCenterId INT = NULL,
    @responsibleThirdPartyId INT = NULL,
    @location NVARCHAR(150) = NULL,
    @createdById INT,
    @outId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @monthlyDepr DECIMAL(18, 4) = ROUND((ISNULL(@acquisitionCost, 0) - ISNULL(@residualValue, 0)) / @usefulLifeMonths, 4);

    IF @id IS NULL OR @id = 0
    BEGIN
        INSERT INTO dbo.[FixedAsset](
            [companyId], [categoryId], [code], [name], [description], [serialNumber],
            [purchaseDate], [activationDate], [acquisitionCost], [residualValue],
            [usefulLifeMonths], [depreciatedMonths], [accumulatedDepreciation],
            [netBookValue], [monthlyDepreciation], [costCenterId],
            [responsibleThirdPartyId], [location], [status], [createdById]
        ) VALUES (
            @companyId, @categoryId, @code, @name, @description, @serialNumber,
            @purchaseDate, @activationDate, @acquisitionCost, ISNULL(@residualValue, 0),
            @usefulLifeMonths, 0, 0,
            @acquisitionCost, @monthlyDepr, @costCenterId,
            @responsibleThirdPartyId, @location, 'ACTIVE', @createdById
        );
        SET @outId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE dbo.[FixedAsset]
        SET [categoryId] = @categoryId, [code] = @code, [name] = @name, [description] = @description,
            [serialNumber] = @serialNumber, [purchaseDate] = @purchaseDate, [activationDate] = @activationDate,
            [acquisitionCost] = @acquisitionCost, [residualValue] = ISNULL(@residualValue, 0),
            [usefulLifeMonths] = @usefulLifeMonths, [monthlyDepreciation] = @monthlyDepr,
            [netBookValue] = @acquisitionCost - [accumulatedDepreciation],
            [costCenterId] = @costCenterId, [responsibleThirdPartyId] = @responsibleThirdPartyId,
            [location] = @location, [updatedAt] = SYSUTCDATETIME()
        WHERE [id] = @id;
        SET @outId = @id;
    END
END;
GO

GO

-- --- OBJETO T-SQL: 11_Reports_Taxes_Tables.sql ---
-- ============================================================================
-- KOREX_CONTABILIDAD - TABLAS DDL PARA REPORTES, IMPUESTOS Y EXÓGENA DIAN (FASE 7)
-- MOTOR: SQL Server (T-SQL)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ExogenaConcept]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ExogenaConcept] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [formatNumber] NVARCHAR(20) NOT NULL,
        [code] NVARCHAR(20) NOT NULL,
        [name] NVARCHAR(255) NOT NULL,
        [columnMapping] NVARCHAR(MAX) NULL,
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_ExogenaConcept_format_code] UNIQUE ([formatNumber], [code])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ExogenaFormatConfig]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ExogenaFormatConfig] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [formatNumber] NVARCHAR(20) NOT NULL,
        [conceptId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[ExogenaConcept]([id]),
        [accountId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Account]([id]),
        [columnType] NVARCHAR(50) NOT NULL,
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_ExogenaFormatConfig_unique] UNIQUE ([companyId], [formatNumber], [conceptId], [accountId], [columnType])
    );
END;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[TaxDeclarationPeriod]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[TaxDeclarationPeriod] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [companyId] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Company]([id]),
        [formType] NVARCHAR(30) NOT NULL,
        [year] INT NOT NULL,
        [periodNumber] INT NOT NULL,
        [totalBaseAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalTaxAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalWithholdingAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [totalPayableAmount] DECIMAL(18, 4) NOT NULL DEFAULT 0,
        [breakdown] NVARCHAR(MAX) NULL,
        [status] NVARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        [filedAt] DATETIME2 NULL,
        [createdById] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[User]([id]),
        [createdAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [UQ_TaxDeclarationPeriod_period] UNIQUE ([companyId], [formType], [year], [periodNumber])
    );
END;

GO

-- --- OBJETO T-SQL: 12_Integrations_Tables.sql ---
-- ============================================================================
-- PROYECTO: KOREX_CONTABILIDAD
-- MODULO: FASE 8 - INTEGRACIONES E INTERFACES DE DATOS (TABLAS DDL)
-- MOTOR: Microsoft SQL Server (Korex_Contabilidad_sql)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DataInterfaceTemplate' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[DataInterfaceTemplate] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(50) NOT NULL UNIQUE,
        [name] NVARCHAR(150) NOT NULL,
        [category] NVARCHAR(50) NOT NULL,
        [formatType] NVARCHAR(20) NOT NULL,
        [mappingConfig] NVARCHAR(MAX) NULL,
        [sampleFile] VARBINARY(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_DataInterfaceTemplate_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_DataInterfaceTemplate_createdAt DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_DataInterfaceTemplate_updatedAt DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BatchImportJob' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[BatchImportJob] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [jobCode] NVARCHAR(50) NOT NULL UNIQUE,
        [companyId] INT NOT NULL,
        [templateCode] NVARCHAR(50) NOT NULL,
        [interfaceType] NVARCHAR(50) NOT NULL,
        [fileName] NVARCHAR(255) NULL,
        [fileSizeBytes] INT NULL,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_BatchImportJob_status DEFAULT 'PENDING',
        [totalRows] INT NOT NULL CONSTRAINT DF_BatchImportJob_totalRows DEFAULT 0,
        [processedRows] INT NOT NULL CONSTRAINT DF_BatchImportJob_processedRows DEFAULT 0,
        [successRows] INT NOT NULL CONSTRAINT DF_BatchImportJob_successRows DEFAULT 0,
        [failedRows] INT NOT NULL CONSTRAINT DF_BatchImportJob_failedRows DEFAULT 0,
        [errorsSummary] NVARCHAR(MAX) NULL,
        [startedAt] DATETIME2 NULL,
        [completedAt] DATETIME2 NULL,
        [userId] INT NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_BatchImportJob_createdAt DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_BatchImportJob_updatedAt DEFAULT SYSUTCDATETIME()
    );

    CREATE INDEX IX_BatchImportJob_companyId ON dbo.[BatchImportJob]([companyId]);
    CREATE INDEX IX_BatchImportJob_status ON dbo.[BatchImportJob]([status]);
    CREATE INDEX IX_BatchImportJob_createdAt ON dbo.[BatchImportJob]([createdAt]);
END;

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ExternalIntegrationEndpoint' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[ExternalIntegrationEndpoint] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(50) NOT NULL UNIQUE,
        [systemName] NVARCHAR(150) NOT NULL,
        [adapterType] NVARCHAR(50) NOT NULL CONSTRAINT DF_ExtEndpoint_adapterType DEFAULT 'API_REST',
        [endpointUrl] NVARCHAR(500) NULL,
        [authType] NVARCHAR(50) NOT NULL CONSTRAINT DF_ExtEndpoint_authType DEFAULT 'BEARER_TOKEN',
        [credentialsEnc] NVARCHAR(MAX) NULL,
        [subscribedEvents] NVARCHAR(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_ExtEndpoint_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_ExtEndpoint_createdAt DEFAULT SYSUTCDATETIME(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_ExtEndpoint_updatedAt DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'IntegrationTransaction' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[IntegrationTransaction] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [txCode] NVARCHAR(50) NOT NULL UNIQUE,
        [endpointCode] NVARCHAR(50) NOT NULL,
        [direction] NVARCHAR(20) NOT NULL,
        [eventType] NVARCHAR(50) NOT NULL,
        [requestPayload] NVARCHAR(MAX) NULL,
        [responsePayload] NVARCHAR(MAX) NULL,
        [httpStatus] INT NULL,
        [durationMs] INT NOT NULL CONSTRAINT DF_IntTx_durationMs DEFAULT 0,
        [status] NVARCHAR(20) NOT NULL CONSTRAINT DF_IntTx_status DEFAULT 'SUCCESS',
        [errorMessage] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_IntTx_createdAt DEFAULT SYSUTCDATETIME()
    );

    CREATE INDEX IX_IntegrationTransaction_endpointCode ON dbo.[IntegrationTransaction]([endpointCode]);
    CREATE INDEX IX_IntegrationTransaction_direction ON dbo.[IntegrationTransaction]([direction]);
    CREATE INDEX IX_IntegrationTransaction_status ON dbo.[IntegrationTransaction]([status]);
    CREATE INDEX IX_IntegrationTransaction_createdAt ON dbo.[IntegrationTransaction]([createdAt]);
END;

GO

-- --- OBJETO T-SQL: 13_AgencyReceipt.sql ---
IF OBJECT_ID('dbo.AgencyReceipt','U') IS NULL
CREATE TABLE dbo.AgencyReceipt (
 reference varchar(40) PRIMARY KEY,
 fingerprint varchar(64) NOT NULL,
 journal int NOT NULL UNIQUE REFERENCES dbo.JournalEntry(id)
);
GO

GO

GO
-- --- OBJETO T-SQL: 14_Balance_LibroAuxiliar.sql ---
CREATE OR ALTER PROCEDURE dbo.spReporteBalanceGeneral
    @companyId INT, @cutoff DATETIME2, @maxLevel INT
AS
BEGIN
    SET NOCOUNT ON;
    WITH totals AS (
        SELECT a.code AS accountCode, a.name AS accountName, a.[level], a.nature,
               SUM(i.debit) AS totalDebit, SUM(i.credit) AS totalCredit
        FROM dbo.JournalEntry j
        JOIN dbo.JournalEntryItem i ON i.journalEntryId = j.id
        JOIN dbo.Account child ON child.id = i.accountId AND child.allowsMovement = 1
        JOIN dbo.Account a ON LEFT(child.code,LEN(a.code)) = a.code
        WHERE j.companyId = @companyId AND j.status = 'POSTED' AND j.entryDate <= @cutoff
          AND LEFT(a.code,1) IN ('1','2','3') AND a.[level] <= @maxLevel
        GROUP BY a.code, a.name, a.[level], a.nature
    )
    SELECT *, CASE LEFT(accountCode,1) WHEN '1' THEN 'ACTIVO' WHEN '2' THEN 'PASIVO' ELSE 'PATRIMONIO' END AS class,
           CASE WHEN nature='DEBIT' THEN totalDebit-totalCredit ELSE totalCredit-totalDebit END AS balance
    FROM totals WHERE totalDebit>0 OR totalCredit>0 ORDER BY accountCode;
END;
GO

CREATE OR ALTER PROCEDURE dbo.spReporteLibroAuxiliar
    @companyId INT, @accountId INT, @startDate DATETIME2, @endDate DATETIME2, @thirdPartyId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    -- Calcular el acumulado antes de limitar las filas visibles al período.
    WITH history AS (
        SELECT j.id AS journalId, i.id AS itemId, j.entryDate, j.entryNumber, i.documentReference,
               t.documentNumber AS thirdPartyNit, t.fullName AS thirdPartyName,
               COALESCE(i.description,j.concept) AS description, i.debit, i.credit,
               SUM(CASE WHEN a.nature='DEBIT' THEN i.debit-i.credit ELSE i.credit-i.debit END)
                   OVER (ORDER BY j.entryDate,j.id,i.id ROWS UNBOUNDED PRECEDING) AS runningBalance
        FROM dbo.JournalEntry j
        JOIN dbo.JournalEntryItem i ON i.journalEntryId=j.id
        JOIN dbo.Account a ON a.id=i.accountId
        LEFT JOIN dbo.ThirdParty t ON t.id=i.thirdPartyId
        WHERE j.companyId=@companyId AND j.status='POSTED' AND i.accountId=@accountId
          AND j.entryDate<=@endDate AND (@thirdPartyId IS NULL OR i.thirdPartyId=@thirdPartyId)
    )
    SELECT entryDate, entryNumber, documentReference, thirdPartyNit, thirdPartyName,
           description, debit, credit, runningBalance
    FROM history WHERE entryDate>=@startDate ORDER BY entryDate,journalId,itemId;
END;
GO
-- --- OBJETO T-SQL: 14_Salespeople_And_AccountRules.sql ---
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

GO

