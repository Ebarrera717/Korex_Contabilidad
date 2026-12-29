// Posiciones porcentuales sobre la captura completa. El primer tema abre la ayuda contextual.
type Screen = { guide: string; name: string; marks: [number, number, string][] };
export const screens: Record<string, Screen> = {
  home: {
    guide: 'tablero',
    name: 'Tablero Ejecutivo',
    marks: [
      [27, 50, 'Indicadores ilustrativos'],
      [27, 79, 'Accesos a las operaciones'],
    ],
  },
  puc: {
    guide: 'puc',
    name: 'Plan de Cuentas (PUC)',
    marks: [
      [15, 29, 'Buscar una cuenta'],
      [83, 12, 'Crear una cuenta'],
    ],
  },
  'third-parties': {
    guide: 'terceros',
    name: 'Terceros y Clientes',
    marks: [
      [13, 40, 'Buscar por documento'],
      [65, 24, 'Crear un tercero'],
    ],
  },
  parameters: {
    guide: 'parametros-catalogo',
    name: 'Maestros y Parámetros',
    marks: [
      [19, 34, 'Elegir el maestro'],
      [20, 51, 'Cambiar de catálogo'],
    ],
  },
  'journal-entries': {
    guide: 'comprobantes',
    name: 'Comprobantes y Asientos',
    marks: [
      [80, 12, 'Nuevo comprobante'],
      [68, 48, 'Filtrar por estado'],
    ],
  },
  queries: {
    guide: 'consultas',
    name: 'Consultas Avanzadas',
    marks: [
      [16, 40, 'Definir el intervalo'],
      [81, 33, 'Ejecutar la consulta'],
    ],
  },
  treasury: {
    guide: 'cajas-flujo',
    name: 'Tesorería y Bancos',
    marks: [
      [77, 12, 'Registrar un movimiento'],
      [26, 50, 'Historial de movimientos'],
    ],
  },
  receivables: {
    guide: 'facturas-venta-cxc',
    name: 'Cartera (CxC)',
    marks: [
      [20, 50, 'Facturas y edades'],
      [22, 64, 'Buscar el documento'],
    ],
  },
  payables: {
    guide: 'facturas-compra-cxp',
    name: 'Proveedores (CxP)',
    marks: [
      [19, 50, 'Facturas y edades'],
      [22, 64, 'Buscar el documento'],
    ],
  },
  'fixed-assets': {
    guide: 'catalogo-categorias-activos',
    name: 'Activos Fijos',
    marks: [
      [63, 13, 'Depreciación del mes'],
      [84, 13, 'Nuevo activo'],
    ],
  },
  reports: {
    guide: 'estados-financieros-niif',
    name: 'Estados Financieros',
    marks: [
      [27, 29, 'Tipo de informe'],
      [83, 13, 'Generar el reporte'],
    ],
  },
  'report-designer': {
    guide: 'disenador',
    name: 'Diseñador de Reportes',
    marks: [
      [77, 15, 'Diseñar un reporte'],
      [40, 60, 'Crear el primer informe'],
    ],
  },
  'reports/books': {
    guide: 'libros-oficiales-contabilidad',
    name: 'Libros Oficiales',
    marks: [
      [22, 30, 'Seleccionar el libro'],
      [82, 14, 'Consultar el libro'],
    ],
  },
  taxes: {
    guide: 'declaraciones-tributarias-dian',
    name: 'Impuestos y DIAN',
    marks: [
      [22, 27, 'Elegir formulario o exógena'],
      [80, 13, 'Recalcular impuestos'],
    ],
  },
  interfaces: {
    guide: 'ingesta-masiva-lote',
    name: 'Interfaces e Importación',
    marks: [
      [21, 28, 'Cambiar de pestaña'],
      [35, 57, 'Tipo de importación'],
    ],
  },
  settings: {
    guide: 'usuarios',
    name: 'Configuración y Usuarios',
    marks: [
      [15, 31, 'Estado de licencia'],
      [31, 46, 'Cambiar de sección'],
    ],
  },
};
