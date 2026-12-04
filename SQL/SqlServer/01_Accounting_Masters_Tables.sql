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



