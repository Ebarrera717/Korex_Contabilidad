export interface ReportColumnMeta {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean';
  pgExpr: string;
  sqlExpr: string;
}

export interface ReportSourceMeta {
  key: string;
  label: string;
  description: string;
  pgFrom: string;
  sqlFrom: string;
  defaultOrderPg: string;
  defaultOrderSql: string;
  columns: ReportColumnMeta[];
}

export const REPORT_SOURCES: Record<string, ReportSourceMeta> = {
  JournalEntryLine: {
    key: 'JournalEntryLine',
    label: 'Movimientos Contables (Auxiliar)',
    description: 'Líneas de asientos contables con cuenta PUC, tercero, centro de costo y valores.',
    pgFrom: `
      public."JournalEntryLine" l
      INNER JOIN public."JournalEntry" j ON j.id = l."journalEntryId"
      INNER JOIN public."DocumentType" dt ON dt.id = j."documentTypeId"
      INNER JOIN public."Account" a ON a.id = l."accountId"
      LEFT JOIN public."ThirdParty" t ON t.id = COALESCE(l."thirdPartyId", j."thirdPartyId")
      LEFT JOIN public."CostCenter" cc ON cc.id = l."costCenterId"
    `,
    sqlFrom: `
      dbo.[JournalEntryLine] l
      INNER JOIN dbo.[JournalEntry] j ON j.[id] = l.[journalEntryId]
      INNER JOIN dbo.[DocumentType] dt ON dt.[id] = j.[documentTypeId]
      INNER JOIN dbo.[Account] a ON a.[id] = l.[accountId]
      LEFT JOIN dbo.[ThirdParty] t ON t.[id] = COALESCE(l.[thirdPartyId], j.[thirdPartyId])
      LEFT JOIN dbo.[CostCenter] cc ON cc.[id] = l.[costCenterId]
    `,
    defaultOrderPg: 'j."entryDate" DESC, j.id DESC, l."lineNumber" ASC',
    defaultOrderSql: 'j.[entryDate] DESC, j.[id] DESC, l.[lineNumber] ASC',
    columns: [
      { key: 'entryDate', label: 'Fecha Contable', type: 'date', pgExpr: 'j."entryDate"', sqlExpr: 'j.[entryDate]' },
      { key: 'documentTypeCode', label: 'Tipo Comprobante', type: 'text', pgExpr: 'dt.code', sqlExpr: 'dt.[code]' },
      { key: 'entryNumber', label: 'N° Comprobante', type: 'text', pgExpr: 'j."entryNumber"', sqlExpr: 'j.[entryNumber]' },
      { key: 'status', label: 'Estado Comprobante', type: 'text', pgExpr: 'j.status', sqlExpr: 'j.[status]' },
      { key: 'accountCode', label: 'Código Cuenta PUC', type: 'text', pgExpr: 'a.code', sqlExpr: 'a.[code]' },
      { key: 'accountName', label: 'Nombre Cuenta PUC', type: 'text', pgExpr: 'a.name', sqlExpr: 'a.[name]' },
      { key: 'thirdPartyDoc', label: 'NIT / Cédula Tercero', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'thirdPartyName', label: 'Nombre Tercero', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'costCenterCode', label: 'Cód. Centro Costo', type: 'text', pgExpr: 'cc.code', sqlExpr: 'cc.[code]' },
      { key: 'costCenterName', label: 'Nombre Centro Costo', type: 'text', pgExpr: 'cc.name', sqlExpr: 'cc.[name]' },
      { key: 'documentReference', label: 'Doc. Referencia', type: 'text', pgExpr: 'l."documentReference"', sqlExpr: 'l.[documentReference]' },
      { key: 'description', label: 'Detalle / Concepto', type: 'text', pgExpr: 'COALESCE(l.description, j.concept)', sqlExpr: 'COALESCE(l.[description], j.[concept])' },
      { key: 'baseAmount', label: 'Base Gravable', type: 'number', pgExpr: 'l."baseAmount"', sqlExpr: 'l.[baseAmount]' },
      { key: 'debit', label: 'Débito', type: 'number', pgExpr: 'l.debit', sqlExpr: 'l.[debit]' },
      { key: 'credit', label: 'Crédito', type: 'number', pgExpr: 'l.credit', sqlExpr: 'l.[credit]' }
    ]
  },
  JournalEntry: {
    key: 'JournalEntry',
    label: 'Comprobantes Contables (Cabecera)',
    description: 'Resumen de comprobantes contables con totales débito/crédito y estado.',
    pgFrom: `
      public."JournalEntry" j
      INNER JOIN public."DocumentType" dt ON dt.id = j."documentTypeId"
      LEFT JOIN public."ThirdParty" t ON t.id = j."thirdPartyId"
    `,
    sqlFrom: `
      dbo.[JournalEntry] j
      INNER JOIN dbo.[DocumentType] dt ON dt.[id] = j.[documentTypeId]
      LEFT JOIN dbo.[ThirdParty] t ON t.[id] = j.[thirdPartyId]
    `,
    defaultOrderPg: 'j."entryDate" DESC, j.id DESC',
    defaultOrderSql: 'j.[entryDate] DESC, j.[id] DESC',
    columns: [
      { key: 'id', label: 'ID Comprobante', type: 'number', pgExpr: 'j.id', sqlExpr: 'j.[id]' },
      { key: 'entryDate', label: 'Fecha Contable', type: 'date', pgExpr: 'j."entryDate"', sqlExpr: 'j.[entryDate]' },
      { key: 'documentTypeCode', label: 'Tipo Comprobante', type: 'text', pgExpr: 'dt.code', sqlExpr: 'dt.[code]' },
      { key: 'documentTypeName', label: 'Nombre Tipo Doc.', type: 'text', pgExpr: 'dt.name', sqlExpr: 'dt.[name]' },
      { key: 'entryNumber', label: 'N° Comprobante', type: 'text', pgExpr: 'j."entryNumber"', sqlExpr: 'j.[entryNumber]' },
      { key: 'thirdPartyDoc', label: 'NIT / Cédula Tercero', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'thirdPartyName', label: 'Nombre Tercero', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'concept', label: 'Concepto General', type: 'text', pgExpr: 'j.concept', sqlExpr: 'j.[concept]' },
      { key: 'totalDebit', label: 'Total Débito', type: 'number', pgExpr: 'j."totalDebit"', sqlExpr: 'j.[totalDebit]' },
      { key: 'totalCredit', label: 'Total Crédito', type: 'number', pgExpr: 'j."totalCredit"', sqlExpr: 'j.[totalCredit]' },
      { key: 'status', label: 'Estado', type: 'text', pgExpr: 'j.status', sqlExpr: 'j.[status]' }
    ]
  },
  ThirdParty: {
    key: 'ThirdParty',
    label: 'Terceros (Información Tributaria y FE)',
    description: 'Maestro general de terceros con datos DIAN, régimen, CIIU, DANE y correo FE.',
    pgFrom: 'public."ThirdParty" t',
    sqlFrom: 'dbo.[ThirdParty] t',
    defaultOrderPg: 't."fullName" ASC',
    defaultOrderSql: 't.[fullName] ASC',
    columns: [
      { key: 'documentType', label: 'Tipo Documento', type: 'text', pgExpr: 't."documentType"', sqlExpr: 't.[documentType]' },
      { key: 'documentNumber', label: 'N° Documento', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'verificationDigit', label: 'DV', type: 'text', pgExpr: 't."verificationDigit"', sqlExpr: 't.[verificationDigit]' },
      { key: 'personType', label: 'Tipo Persona', type: 'text', pgExpr: 't."personType"', sqlExpr: 't.[personType]' },
      { key: 'fullName', label: 'Nombre / Razón Social', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'tradeName', label: 'Nombre Comercial', type: 'text', pgExpr: 't."tradeName"', sqlExpr: 't.[tradeName]' },
      { key: 'taxRegime', label: 'Régimen Tributario', type: 'text', pgExpr: 't."taxRegime"', sqlExpr: 't.[taxRegime]' },
      { key: 'fiscalResponsibilities', label: 'Responsabilidades DIAN', type: 'text', pgExpr: 't."fiscalResponsibilities"', sqlExpr: 't.[fiscalResponsibilities]' },
      { key: 'ciiuCode', label: 'Código CIIU', type: 'text', pgExpr: 't."ciiuCode"', sqlExpr: 't.[ciiuCode]' },
      { key: 'billingEmail', label: 'Correo Fact. Electrónica', type: 'text', pgExpr: 't."billingEmail"', sqlExpr: 't.[billingEmail]' },
      { key: 'phone', label: 'Teléfono', type: 'text', pgExpr: 't.phone', sqlExpr: 't.[phone]' },
      { key: 'address', label: 'Dirección Fiscal', type: 'text', pgExpr: 't.address', sqlExpr: 't.[address]' },
      { key: 'city', label: 'Ciudad / Municipio', type: 'text', pgExpr: 't.city', sqlExpr: 't.[city]' },
      { key: 'municipalityCode', label: 'Cód. DANE Mpio', type: 'text', pgExpr: 't."municipalityCode"', sqlExpr: 't.[municipalityCode]' },
      { key: 'isCustomer', label: 'Es Cliente', type: 'boolean', pgExpr: 't."isCustomer"', sqlExpr: 't.[isCustomer]' },
      { key: 'isSupplier', label: 'Es Proveedor', type: 'boolean', pgExpr: 't."isSupplier"', sqlExpr: 't.[isSupplier]' },
      { key: 'isActive', label: 'Activo', type: 'boolean', pgExpr: 't."isActive"', sqlExpr: 't.[isActive]' }
    ]
  },
  ThirdPartySubdivision: {
    key: 'ThirdPartySubdivision',
    label: 'Clientes y Proveedores (Subdivisiones)',
    description: 'Subdivisiones comerciales (sucursales/sedes) de clientes y proveedores por tercero.',
    pgFrom: `
      public."ThirdPartySubdivision" s
      INNER JOIN public."ThirdParty" t ON t.id = s."thirdPartyId"
      LEFT JOIN public."Account" a ON a.id = s."accountId"
    `,
    sqlFrom: `
      dbo.[ThirdPartySubdivision] s
      INNER JOIN dbo.[ThirdParty] t ON t.[id] = s.[thirdPartyId]
      LEFT JOIN dbo.[Account] a ON a.[id] = s.[accountId]
    `,
    defaultOrderPg: 't."fullName" ASC, s.code ASC',
    defaultOrderSql: 't.[fullName] ASC, s.[code] ASC',
    columns: [
      { key: 'subdivisionType', label: 'Tipo (CUSTOMER/SUPPLIER)', type: 'text', pgExpr: 's."subdivisionType"', sqlExpr: 's.[subdivisionType]' },
      { key: 'code', label: 'Código Subdivisión', type: 'text', pgExpr: 's.code', sqlExpr: 's.[code]' },
      { key: 'name', label: 'Nombre Subdivisión / Sede', type: 'text', pgExpr: 's.name', sqlExpr: 's.[name]' },
      { key: 'thirdPartyDoc', label: 'NIT / Cédula Tercero', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'thirdPartyName', label: 'Razón Social Tercero', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'branchAddress', label: 'Dirección Sede', type: 'text', pgExpr: 's."branchAddress"', sqlExpr: 's.[branchAddress]' },
      { key: 'city', label: 'Ciudad', type: 'text', pgExpr: 's.city', sqlExpr: 's.[city]' },
      { key: 'contactName', label: 'Contacto', type: 'text', pgExpr: 's."contactName"', sqlExpr: 's.[contactName]' },
      { key: 'billingEmail', label: 'Correo FE Sede', type: 'text', pgExpr: 's."billingEmail"', sqlExpr: 's.[billingEmail]' },
      { key: 'paymentTermCode', label: 'Condición Pago', type: 'text', pgExpr: 's."paymentTermCode"', sqlExpr: 's.[paymentTermCode]' },
      { key: 'paymentDays', label: 'Días Plazo', type: 'number', pgExpr: 's."paymentDays"', sqlExpr: 's.[paymentDays]' },
      { key: 'creditLimit', label: 'Cupo Crédito', type: 'number', pgExpr: 's."creditLimit"', sqlExpr: 's.[creditLimit]' },
      { key: 'accountCode', label: 'Cuenta Contable', type: 'text', pgExpr: 'a.code', sqlExpr: 'a.[code]' },
      { key: 'isActive', label: 'Activo', type: 'boolean', pgExpr: 's."isActive"', sqlExpr: 's.[isActive]' }
    ]
  },
  Account: {
    key: 'Account',
    label: 'Plan Único de Cuentas (PUC)',
    description: 'Catálogo de cuentas contables con niveles, naturaleza y exigencias.',
    pgFrom: 'public."Account" a',
    sqlFrom: 'dbo.[Account] a',
    defaultOrderPg: 'a.code ASC',
    defaultOrderSql: 'a.[code] ASC',
    columns: [
      { key: 'code', label: 'Código Cuenta', type: 'text', pgExpr: 'a.code', sqlExpr: 'a.[code]' },
      { key: 'name', label: 'Nombre Cuenta', type: 'text', pgExpr: 'a.name', sqlExpr: 'a.[name]' },
      { key: 'level', label: 'Nivel', type: 'number', pgExpr: 'a.level', sqlExpr: 'a.[level]' },
      { key: 'nature', label: 'Naturaleza', type: 'text', pgExpr: 'a.nature', sqlExpr: 'a.[nature]' },
      { key: 'allowsMovement', label: 'Permite Movimiento', type: 'boolean', pgExpr: 'a."allowsMovement"', sqlExpr: 'a.[allowsMovement]' },
      { key: 'requiresThirdParty', label: 'Exige Tercero', type: 'boolean', pgExpr: 'a."requiresThirdParty"', sqlExpr: 'a.[requiresThirdParty]' },
      { key: 'requiresCostCenter', label: 'Exige Centro Costo', type: 'boolean', pgExpr: 'a."requiresCostCenter"', sqlExpr: 'a.[requiresCostCenter]' },
      { key: 'isActive', label: 'Activa', type: 'boolean', pgExpr: 'a."isActive"', sqlExpr: 'a.[isActive]' }
    ]
  },
  ReceivableInvoice: {
    key: 'ReceivableInvoice',
    label: 'Cartera - Facturas de Venta (CxC)',
    description: 'Facturas de venta emitidas con valores, abonos y saldo pendiente.',
    pgFrom: `
      public."ReceivableInvoice" r
      INNER JOIN public."ThirdParty" t ON t.id = r."thirdPartyId"
    `,
    sqlFrom: `
      dbo.[ReceivableInvoice] r
      INNER JOIN dbo.[ThirdParty] t ON t.[id] = r.[thirdPartyId]
    `,
    defaultOrderPg: 'r."issueDate" DESC, r.id DESC',
    defaultOrderSql: 'r.[issueDate] DESC, r.[id] DESC',
    columns: [
      { key: 'invoiceNumber', label: 'N° Factura', type: 'text', pgExpr: 'r."invoiceNumber"', sqlExpr: 'r.[invoiceNumber]' },
      { key: 'issueDate', label: 'Fecha Emisión', type: 'date', pgExpr: 'r."issueDate"', sqlExpr: 'r.[issueDate]' },
      { key: 'dueDate', label: 'Fecha Vencimiento', type: 'date', pgExpr: 'r."dueDate"', sqlExpr: 'r.[dueDate]' },
      { key: 'thirdPartyDoc', label: 'NIT / Cédula Cliente', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'thirdPartyName', label: 'Cliente', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'subtotal', label: 'Subtotal', type: 'number', pgExpr: 'r.subtotal', sqlExpr: 'r.[subtotal]' },
      { key: 'taxAmount', label: 'IVA / Impuestos', type: 'number', pgExpr: 'r."taxAmount"', sqlExpr: 'r.[taxAmount]' },
      { key: 'totalAmount', label: 'Total Factura', type: 'number', pgExpr: 'r."totalAmount"', sqlExpr: 'r.[totalAmount]' },
      { key: 'paidAmount', label: 'Total Abonado', type: 'number', pgExpr: 'r."paidAmount"', sqlExpr: 'r.[paidAmount]' },
      { key: 'balance', label: 'Saldo Pendiente', type: 'number', pgExpr: 'r.balance', sqlExpr: 'r.[balance]' },
      { key: 'status', label: 'Estado', type: 'text', pgExpr: 'r.status', sqlExpr: 'r.[status]' }
    ]
  },
  PayableInvoice: {
    key: 'PayableInvoice',
    label: 'Proveedores - Facturas de Compra (CxP)',
    description: 'Facturas de compra registradas con valores, pagos y saldo por pagar.',
    pgFrom: `
      public."PayableInvoice" p
      INNER JOIN public."ThirdParty" t ON t.id = p."thirdPartyId"
    `,
    sqlFrom: `
      dbo.[PayableInvoice] p
      INNER JOIN dbo.[ThirdParty] t ON t.[id] = p.[thirdPartyId]
    `,
    defaultOrderPg: 'p."issueDate" DESC, p.id DESC',
    defaultOrderSql: 'p.[issueDate] DESC, p.[id] DESC',
    columns: [
      { key: 'invoiceNumber', label: 'N° Factura Interna', type: 'text', pgExpr: 'p."invoiceNumber"', sqlExpr: 'p.[invoiceNumber]' },
      { key: 'supplierInvoiceNumber', label: 'Factura Proveedor', type: 'text', pgExpr: 'p."supplierInvoiceNumber"', sqlExpr: 'p.[supplierInvoiceNumber]' },
      { key: 'issueDate', label: 'Fecha Emisión', type: 'date', pgExpr: 'p."issueDate"', sqlExpr: 'p.[issueDate]' },
      { key: 'dueDate', label: 'Fecha Vencimiento', type: 'date', pgExpr: 'p."dueDate"', sqlExpr: 'p.[dueDate]' },
      { key: 'thirdPartyDoc', label: 'NIT Proveedor', type: 'text', pgExpr: 't."documentNumber"', sqlExpr: 't.[documentNumber]' },
      { key: 'thirdPartyName', label: 'Proveedor', type: 'text', pgExpr: 't."fullName"', sqlExpr: 't.[fullName]' },
      { key: 'totalAmount', label: 'Total Factura', type: 'number', pgExpr: 'p."totalAmount"', sqlExpr: 'p.[totalAmount]' },
      { key: 'paidAmount', label: 'Total Pagado', type: 'number', pgExpr: 'p."paidAmount"', sqlExpr: 'p.[paidAmount]' },
      { key: 'balance', label: 'Saldo por Pagar', type: 'number', pgExpr: 'p.balance', sqlExpr: 'p.[balance]' },
      { key: 'status', label: 'Estado', type: 'text', pgExpr: 'p.status', sqlExpr: 'p.[status]' }
    ]
  },
  CostCenter: {
    key: 'CostCenter',
    label: 'Centros de Costo',
    description: 'Estructura analítica de centros de costo.',
    pgFrom: 'public."CostCenter" cc',
    sqlFrom: 'dbo.[CostCenter] cc',
    defaultOrderPg: 'cc.code ASC',
    defaultOrderSql: 'cc.[code] ASC',
    columns: [
      { key: 'code', label: 'Código', type: 'text', pgExpr: 'cc.code', sqlExpr: 'cc.[code]' },
      { key: 'name', label: 'Nombre', type: 'text', pgExpr: 'cc.name', sqlExpr: 'cc.[name]' },
      { key: 'level', label: 'Nivel', type: 'number', pgExpr: 'cc.level', sqlExpr: 'cc.[level]' },
      { key: 'isActive', label: 'Activo', type: 'boolean', pgExpr: 'cc."isActive"', sqlExpr: 'cc.[isActive]' }
    ]
  }
};
