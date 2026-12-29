-- ============================================================================
-- KOREX_CONTABILIDAD - MAESTRO DE VENDEDORES Y REGLAS OBLIGATORIAS DE CUENTA (POSTGRESQL)
-- Archivo: SQL/Table/08_Salespeople_And_AccountRules.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS public."Salesperson" (
    id SERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    "documentNumber" VARCHAR(30),
    email VARCHAR(150),
    phone VARCHAR(50),
    "commissionRate" NUMERIC(18,4) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public."ThirdPartySubdivision"
    ADD COLUMN IF NOT EXISTS "salespersonId" INTEGER REFERENCES public."Salesperson"(id);

CREATE TABLE IF NOT EXISTS public."AccountTypeRule" (
    id SERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    "requiresThirdParty" BOOLEAN NOT NULL DEFAULT false,
    "requiresCostCenter" BOOLEAN NOT NULL DEFAULT false,
    "requiresInvoice" BOOLEAN NOT NULL DEFAULT false,
    "requiresDueDate" BOOLEAN NOT NULL DEFAULT false,
    "requiresSalesperson" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public."Account"
    ADD COLUMN IF NOT EXISTS "accountTypeCode" VARCHAR(40),
    ADD COLUMN IF NOT EXISTS "requiresInvoice" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "requiresDueDate" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "requiresSalesperson" BOOLEAN NOT NULL DEFAULT false;

INSERT INTO public."AccountTypeRule" (code, name, "requiresThirdParty", "requiresCostCenter", "requiresInvoice", "requiresDueDate", "isActive")
VALUES
    ('CAJA_BANCOS', 'Caja y Bancos', false, false, false, false, true),
    ('CXC', 'Cuentas por Cobrar (Clientes)', true, false, true, true, true),
    ('CXP', 'Cuentas por Pagar (Proveedores)', true, false, true, true, true),
    ('INGRESOS', 'Ingresos Operacionales', true, true, false, false, true),
    ('GASTOS', 'Gastos Administrativos y Ventas', true, true, false, false, true),
    ('COSTOS', 'Costos de Ventas y Operación', false, true, false, false, true),
    ('IMPUESTOS', 'Impuestos y Retenciones', true, false, false, false, true)
ON CONFLICT (code) DO NOTHING;
