export interface Lesson {
  screen: string;
  title: string;
  steps: string[];
  example: [string, string];
  faq: [string, string][];
}

export const lessons: Record<string, Lesson> = {
  tablero: {
    screen: 'home',
    title: 'Tablero Ejecutivo',
    steps: [
      'Ubica los accesos rápidos y comprueba la empresa y el período de la cabecera.',
      'Elige el acceso de la tarea y revisa el filtro de fechas en la pantalla de destino.',
    ],
    example: [
      'Para consultar el activo de marzo, abre Estados Financieros y selecciona el corte del 31 de marzo.',
      'Contrasta el saldo con el balance del mismo corte.',
    ],
    faq: [
      [
        '¿Puedo usar las tarjetas para cerrar el mes?',
        'Las cifras del tablero son ilustrativas. Usa los informes calculados para el cierre.',
      ],
    ],
  },
  'seguridad-cifrado': {
    screen: 'settings',
    title: 'Acceso seguro',
    steps: [
      'Comprueba el dominio y la empresa antes de introducir tus credenciales.',
      'Escribe tu correo y contraseña personales. Solicita el alta al administrador si no tienes cuenta. Cierra la sesión al cambiar de equipo.',
    ],
    example: [
      'Al terminar una consulta en un equipo compartido, cierra la sesión y vuelve a abrir la página.',
      'La aplicación debe solicitar identificación.',
    ],
    faq: [
      [
        '¿Qué puedo enviar a soporte?',
        'Indica hora y operación. Oculta claves y datos personales en las capturas.',
      ],
    ],
  },
  'partida-doble': {
    screen: 'journal-entries',
    title: 'Partida doble',
    steps: [
      'Separa cada valor en una línea de débito o de crédito según el soporte.',
      'Suma ambos lados antes de guardar y comprueba la diferencia.',
    ],
    example: [
      'Registra en una práctica un débito de $120.000 y créditos de $100.000 y $20.000.',
      'Cada lado suma $120.000 y la diferencia es cero.',
    ],
    faq: [
      [
        '¿Puedo ajustar la diferencia en cualquier cuenta?',
        'Revisa el soporte y la naturaleza de cada línea. Evita movimientos sin justificación.',
      ],
    ],
  },
  usuarios: {
    screen: 'settings',
    title: 'Usuarios y permisos',
    steps: [
      'En Gestión de Usuarios y Roles revisa las funciones que necesita la persona.',
      'Comprueba los permisos del rol y asígnalo al usuario correcto. Verifica su estado.',
    ],
    example: [
      'Para un auxiliar de consulta, prueba el rol con una cuenta de ensayo.',
      'Comprueba que puede consultar sin autorizar movimientos.',
    ],
    faq: [
      [
        '¿Qué reviso si no aparece una opción?',
        'Confirma el rol y el estado de la cuenta antes de iniciar otra sesión.',
      ],
    ],
  },
  licencia: {
    screen: 'settings',
    title: 'Estado de la licencia',
    steps: [
      'En Infraestructura y Base de Datos identifica la empresa y el entorno.',
      'Compara la vigencia mostrada con el contrato y reporta diferencias al administrador.',
    ],
    example: [
      'Si la sede de pruebas aparece sin licencia, registra el nombre de la sede y el aviso.',
      'El administrador debe confirmar la correspondencia del certificado y la empresa.',
    ],
    faq: [['¿Puedo usar el certificado de otra sede?', 'Solicita uno autorizado para esta instalación.']],
  },
  empresa: {
    screen: 'settings',
    title: 'Datos de la empresa',
    steps: [
      'En Datos de la Empresa contrasta la razón social y el NIT con el registro tributario.',
      'Revisa los datos de contacto y guarda solo si estás autorizado.',
    ],
    example: [
      'Ante un cambio de domicilio, modifica la dirección sin cambiar el NIT.',
      'Vuelve a abrir la ficha y compara la dirección con el soporte.',
    ],
    faq: [['¿Qué hago si el NIT es distinto?', 'Detén la edición y confirma que estás en la empresa correcta.']],
  },
  puc: {
    screen: 'puc',
    title: 'Plan único de cuentas',
    steps: [
      'Busca el código antes de usar Nueva Cuenta PUC.',
      'Selecciona el Tipo de Cuenta y revisa las reglas que se completan automáticamente. Si aparece Exige Vendedor, confirma que corresponda a la operación antes de guardar.',
      'Comprueba la cuenta superior, la naturaleza y si admite movimientos antes de guardar.',
    ],
    example: [
      'Para una subcuenta de caja, compara su prefijo con la cuenta de caja autorizada.',
      'El código aparece una sola vez bajo la cuenta prevista.',
    ],
    faq: [['¿Por qué no puedo usarla en un asiento?', 'Verifica que esté activa y admita movimientos directos.']],
  },
  terceros: {
    screen: 'third-parties',
    title: 'Clientes y proveedores',
    steps: [
      'Busca el documento antes de crear una ficha.',
      'En Subdivisiones, selecciona Vendedor Asignado para cada cliente. Si falta alguno, el sistema impide guardar. Revisa el catálogo en Parámetros > Vendedores.',
      'Compara tipo de documento, identificación, dígito de verificación y datos fiscales con el soporte.',
    ],
    example: [
      'Si un cliente también es proveedor, localiza primero su identificación.',
      'Verifica que la ficha corresponda a la misma persona y evita duplicarla.',
    ],
    faq: [
      [
        '¿Qué hago si cambia la razón social?',
        'Confirma la identificación con el registro actualizado antes de editar.',
      ],
    ],
  },
  'parametros-catalogo': {
    screen: 'parameters',
    title: 'Parámetros fiscales y vendedores',
    steps: [
      'Abre Parámetros DIAN y Fiscales y elige el catálogo que vas a revisar.',
      'Contrasta el código y la descripción con la fuente vigente antes de guardar.',
      'Para dar de alta a un vendedor, abre Vendedores en Parámetros. Comprueba que no exista, completa Código y Nombre Completo, pulsa Guardar Vendedor y verifica el registro en el catálogo.',
    ],
    example: [
      'Busca la actividad económica de un tercero en Actividades CIIU.',
      'Verifica que coincidan tanto el código como el nombre.',
    ],
    faq: [['¿Qué reviso si falta una opción?', 'Comprueba el catálogo seleccionado y el estado del registro.']],
  },
  'centros-costo': {
    screen: 'parameters',
    title: 'Centros de costo',
    steps: [
      'En Centros de Costo busca el código de la unidad responsable.',
      'Revisa el nombre y la vigencia antes de usarlo en el comprobante.',
    ],
    example: [
      'Para separar los gastos de dos oficinas, identifica el centro que corresponde a la factura.',
      'El gasto queda asociado a la oficina del soporte.',
    ],
    faq: [
      [
        '¿Debo crear otro centro si cambia el nombre?',
        'Consulta al responsable para conservar el historial del código existente.',
      ],
    ],
  },
  bancos: {
    screen: 'parameters',
    title: 'Bancos y cuentas',
    steps: [
      'En Bancos identifica la entidad por su código y nombre.',
      'Comprueba en Tesorería que la cuenta operativa corresponde a esa entidad.',
    ],
    example: [
      'Si una entidad tiene dos cuentas, compara los últimos dígitos con el extracto.',
      'El movimiento debe afectar solo la cuenta elegida.',
    ],
    faq: [
      [
        '¿Registrar el banco crea un saldo?',
        'El catálogo identifica la entidad. Comprueba los saldos en Tesorería.',
      ],
    ],
  },
  impuestos: {
    screen: 'taxes',
    title: 'Impuestos y retenciones',
    steps: [
      'Identifica el impuesto y el período al que corresponde el soporte.',
      'Compara base, tarifa y valor registrado con el auxiliar antes de declarar.',
    ],
    example: [
      'Si la base gravable es $100.000 y aplica el 19 %, calcula el valor esperado.',
      'El impuesto del ejemplo es $19.000.',
    ],
    faq: [
      [
        '¿Una tarifa sirve para todas las operaciones?',
        'Confirma la norma, el concepto y la vigencia aplicables.',
      ],
    ],
  },
  'documentos-consecutivos': {
    screen: 'parameters',
    title: 'Tipos y consecutivos',
    steps: [
      'En Tipos de Comprobante identifica el código del documento.',
      'En Configuración y Usuarios revisa Consecutivos de Documentos y compara la serie con el último comprobante.',
    ],
    example: [
      'Si el último número usado es 87, revisa si el campo indica el último o el próximo.',
      'Comprueba que el siguiente número disponible sea 88 antes de emitir.',
    ],
    faq: [
      ['¿Puedo reutilizar un número anulado?', 'Conserva la trazabilidad de la serie y consulta cualquier salto.'],
    ],
  },
  comprobantes: {
    screen: 'journal-entries',
    title: 'Registrar un comprobante',
    steps: [
      'Pulsa Nuevo Comprobante y completa tipo, fecha y concepto del soporte.',
      'Agrega al menos dos líneas con sus cuentas y valores. Comprueba el balance antes de guardar.',
    ],
    example: [
      'Para un gasto de $80.000 pagado en efectivo, carga el gasto y acredita caja por el mismo valor.',
      'Comprueba en la lista el concepto, estado y ambos totales.',
    ],
    faq: [
      [
        '¿Qué hago si no aparece al guardar?',
        'Refresca la lista y busca la referencia antes de repetir el registro.',
      ],
    ],
  },
  contabilizacion: {
    screen: 'journal-entries',
    title: 'Asentar un borrador',
    steps: [
      'Localiza el borrador por consecutivo y verifica fecha, período y soporte.',
      'Revisa débitos y créditos. Usa Asentar y confirma solo con autorización.',
    ],
    example: [
      'Antes de asentar un comprobante de $250.000 compara ambos lados con la factura.',
      'Verifica que figure como asentado y aparezca en los libros del período.',
    ],
    faq: [
      ['¿Qué hago si el período está cerrado?', 'Consulta al responsable del cierre antes de cambiar la fecha.'],
    ],
  },
  'reversiones-anulaciones': {
    screen: 'journal-entries',
    title: 'Anular un comprobante',
    steps: [
      'Identifica el consecutivo y comprueba que no sea el documento correcto de otra operación.',
      'Usa Anular si está disponible y registra el motivo solicitado con autorización.',
    ],
    example: [
      'Ante dos registros del mismo soporte identifica el duplicado por fecha y consecutivo.',
      'Comprueba que solo el duplicado quede anulado y concilia el saldo.',
    ],
    faq: [
      ['¿Y si el documento ya está cerrado?', 'Solicita al contador el procedimiento de reversión autorizado.'],
    ],
  },
  'periodos-cierre-anual': {
    screen: 'settings',
    title: 'Períodos y cierre anual',
    steps: [
      'En Períodos Fiscales y Cierre Anual revisa año, mes y estado.',
      'Concilia auxiliares y balance, resguarda la información y solicita aprobación antes del cierre.',
    ],
    example: [
      'Para diciembre comprueba que no queden borradores del ejercicio pendientes de revisión.',
      'Verifica el estado del período y compara saldos finales e iniciales del ejercicio siguiente.',
    ],
    faq: [['¿Cómo pruebo el cierre?', 'Utiliza una copia aislada con respaldo recuperable.']],
  },
  consultas: {
    screen: 'queries',
    title: 'Consultas avanzadas',
    steps: [
      'Define Fecha Desde, Fecha Hasta y la vista de detalle o resumen.',
      'Filtra por cuenta o comprobante y revisa el estado antes de exportar o guardar la consulta.',
    ],
    example: [
      'Para investigar una diferencia de caja selecciona la cuenta y el estado Contabilizado del mes.',
      'Compara el total con el auxiliar del mismo período.',
    ],
    faq: [
      [
        '¿Por qué cambia el número de filas?',
        'El resumen agrupa líneas por comprobante. Usa el detalle para revisar movimientos.',
      ],
    ],
  },
  'cajas-flujo': {
    screen: 'treasury',
    title: 'Disponibilidad de caja y bancos',
    steps: [
      'Identifica la caja o cuenta bancaria y su saldo en libros.',
      'Revisa el Historial de Movimientos y compara las referencias con los soportes.',
    ],
    example: ['Una caja inicia con $90.000, recibe $30.000 y paga $20.000.', 'El saldo esperado es $100.000.'],
    faq: [
      ['¿Por qué difiere del efectivo?', 'Revisa movimientos pendientes y realiza el arqueo antes de ajustar.'],
    ],
  },
  'ingresos-recibos-caja': {
    screen: 'treasury',
    title: 'Recibo de caja',
    steps: [
      'Pulsa Movimiento de Tesorería y elige Ingreso / Recibo de Caja y la cuenta receptora.',
      'Completa fecha, monto, motivo y referencia. Revisa antes de registrar.',
    ],
    example: [
      'Identifica un ingreso de $45.000 con la referencia del recibo.',
      'El historial muestra una entrada de $45.000 en la cuenta seleccionada.',
    ],
    faq: [
      ['¿Se aplica a una factura automáticamente?', 'Verifica el saldo en Cartera antes de realizar otro cruce.'],
    ],
  },
  'egresos-pagos': {
    screen: 'treasury',
    title: 'Egreso de tesorería',
    steps: [
      'En Movimiento de Tesorería elige Egreso / Pago y la cuenta de origen.',
      'Contrasta importe, fecha y referencia con el comprobante de pago antes de registrar.',
    ],
    example: [
      'Compara una salida de $60.000 con el soporte bancario.',
      'Verifica la disminución de $60.000 en la cuenta de origen.',
    ],
    faq: [
      [
        '¿Debo registrar de nuevo un pago de proveedores?',
        'Revisa primero si el giro ya aparece en el historial.',
      ],
    ],
  },
  'transferencias-internas': {
    screen: 'treasury',
    title: 'Traslados internos',
    steps: [
      'Identifica las cuentas de origen y destino y revisa sus saldos.',
      'Antes de confirmar Transferencia entre Cuentas comprueba que puedas identificar ambos extremos. Si falta el destino, detente y consulta a Tesorería.',
    ],
    example: [
      'Para trasladar $70.000 de caja al banco, coteja el retiro y la consignación.',
      'La caja baja y el banco sube $70.000. El total combinado se conserva sin comisiones.',
    ],
    faq: [
      [
        '¿Qué hago si solo aparece una salida?',
        'Verifica el soporte y reporta la diferencia antes de repetir el traslado.',
      ],
    ],
  },
  'conciliacion-bancaria': {
    screen: 'treasury',
    title: 'Conciliación bancaria',
    steps: [
      'Compara el extracto con el Historial de Movimientos del mismo corte.',
      'Cruza fecha, importe y referencia. Separa las diferencias y documenta los pendientes.',
    ],
    example: [
      'Si el banco registra una comisión de $8.000 que falta en libros, identifica el soporte.',
      'La diferencia pendiente debe coincidir con la comisión.',
    ],
    faq: [
      [
        '¿Puedo dar por conciliado un archivo al seleccionarlo?',
        'La vista de conciliación no acredita el cruce. Valida el resultado con los movimientos y el extracto.',
      ],
    ],
  },
  'facturas-venta-cxc': {
    screen: 'receivables',
    title: 'Facturas de venta',
    steps: [
      'Busca el cliente y el número de factura en Cartera.',
      'Contrasta emisión, vencimiento y saldo con el soporte antes de usar Abonar / Recaudo.',
    ],
    example: [
      'Para una venta de $500.000 con abonos de $150.000 calcula el pendiente.',
      'La deuda del cliente debe ser $350.000.',
    ],
    faq: [
      [
        '¿Qué hago si no aparece la factura?',
        'Confirma la empresa y el registro de origen antes de aplicar un recaudo.',
      ],
    ],
  },
  'facturas-compra-cxp': {
    screen: 'payables',
    title: 'Facturas de compra',
    steps: [
      'En Proveedores identifica proveedor, factura y fecha de vencimiento.',
      'Descuenta pagos aplicados y verifica el saldo antes de usar Pagar Factura.',
    ],
    example: [
      'Una compra de $320.000 tiene un pago previo de $120.000.',
      'Comprueba que solo queden $200.000 por pagar.',
    ],
    faq: [
      [
        '¿Basta con el número de factura?',
        'Confirma también la identificación del proveedor. Dos proveedores pueden usar la misma serie.',
      ],
    ],
  },
  'cruces-recaudos-pagos': {
    screen: 'receivables',
    title: 'Aplicar abonos y pagos',
    steps: [
      'Usa Abonar / Recaudo en Cartera o Pagar Factura en Proveedores.',
      'Revisa el número y saldo del cuadro. Ingresa el importe del soporte y confirma una sola vez.',
    ],
    example: [
      'Abona $40.000 a una factura pendiente de $100.000.',
      'Actualiza el listado y verifica el nuevo saldo de $60.000.',
    ],
    faq: [['¿Qué hago si el importe supera el saldo?', 'Detén el cruce y consulta el tratamiento del excedente.']],
  },
  'notas-credito-debito': {
    screen: 'payables',
    title: 'Control de notas de ajuste',
    steps: [
      'Identifica tercero, factura original y causa del ajuste.',
      'Contrasta la nota autorizada con el saldo de la factura. Solicita su registro al responsable si no hay una opción de emisión.',
    ],
    example: [
      'Una devolución aprobada reduce una deuda de $90.000 en $15.000.',
      'El saldo ajustado debe ser $75.000 antes de pagar.',
    ],
    faq: [
      [
        '¿Puedo simular una nota con un pago?',
        'Un pago registra dinero. La corrección requiere su propio soporte.',
      ],
    ],
  },
  'edades-cartera-proveedores': {
    screen: 'receivables',
    title: 'Saldos por edades',
    steps: [
      'En Cartera o Proveedores abre la vista de edades.',
      'Compara el vencimiento con la fecha de corte y revisa los tramos por tercero.',
    ],
    example: [
      'Una factura vencida el 1 de abril lleva 10 días vencida el 11 de abril.',
      'El saldo debe figurar en el tramo que incluye 10 días.',
    ],
    faq: [['¿Uso la fecha de emisión?', 'El atraso se determina desde el vencimiento.']],
  },
  'anticipos-terceros': {
    screen: 'payables',
    title: 'Verificar anticipos',
    steps: [
      'Localiza el tercero y el soporte del anticipo en el auxiliar.',
      'Pide la aplicación autorizada a la factura y verifica el saldo antes de ordenar otro pago.',
    ],
    example: [
      'Un anticipo de $80.000 se aplica a una compra de $200.000.',
      'Deben quedar $120.000 por pagar si no hay otros ajustes.',
    ],
    faq: [['¿Y si sigue el saldo original?', 'Confirma el cruce con Contabilidad antes de pagar.']],
  },
  'catalogo-categorias-activos': {
    screen: 'fixed-assets',
    title: 'Registrar un activo',
    steps: [
      'Abre el registro de activo e identifica placa, descripción y categoría.',
      'Revisa fecha de compra, costo, vida útil y valor residual con el soporte.',
    ],
    example: [
      'Para un equipo con placa EQ-01, busca primero esa placa en el listado.',
      'Verifica una única ficha con el costo de adquisición correcto.',
    ],
    faq: [['¿Qué categoría utilizo?', 'Consulta la política de activos antes de asignar vida útil y cuentas.']],
  },
  'motor-depreciacion-mensual': {
    screen: 'fixed-assets',
    title: 'Depreciación mensual',
    steps: [
      'Comprueba el período, las altas y la última depreciación contabilizada.',
      'Usa Ejecutar Depreciación Mensual solo si corresponde y revisa el aviso antes de confirmar.',
    ],
    example: [
      'En línea recta, un costo de $1.200.000 sin residual se distribuye en 12 meses completos.',
      'La cuota esperada es $100.000 por mes completo.',
    ],
    faq: [
      [
        '¿Puedo repetir el proceso tras una demora?',
        'Busca el comprobante y verifica el acumulado antes de repetirlo.',
      ],
    ],
  },
  'mejoras-adiciones-capitalizables': {
    screen: 'fixed-assets',
    title: 'Mejoras de activos',
    steps: [
      'Identifica la placa y separa mejoras autorizadas de mantenimiento ordinario.',
      'Compara el costo anterior con el valor aprobado y solicita el ajuste documentado al responsable.',
    ],
    example: [
      'A un activo de $800.000 se le incorpora una mejora de $100.000.',
      'Comprueba un costo de $900.000 y revisa la vida útil actualizada.',
    ],
    faq: [
      [
        '¿Toda reparación aumenta el costo?',
        'La clasificación depende de la política contable y del beneficio adicional.',
      ],
    ],
  },
  'bajas-enajenaciones-activos': {
    screen: 'fixed-assets',
    title: 'Retiro o venta de activos',
    steps: [
      'Reúne la autorización de baja y el historial de la placa.',
      'Calcula el valor pendiente y verifica con Contabilidad la fecha y el soporte del retiro.',
    ],
    example: [
      'Un equipo de $600.000 acumula $450.000 de depreciación.',
      'Quedan $150.000 en libros antes del retiro, sin otros ajustes.',
    ],
    faq: [['¿Qué reviso después de la baja?', 'Confirma el estado del activo y que no se siga depreciando.']],
  },
  'cuadro-resumen-activos': {
    screen: 'fixed-assets',
    title: 'Valor en libros',
    steps: [
      'Revisa Costo Histórico Total y Depreciación Acumulada.',
      'Compara la diferencia con Valor Neto en Libros y concilia con el mayor.',
    ],
    example: [
      'Si el costo es $900.000 y la depreciación $300.000, calcula el neto.',
      'El resumen debe indicar $600.000.',
    ],
    faq: [['¿Qué reviso si difiere del mayor?', 'Compara fechas de alta, bajas y último período depreciado.']],
  },
  'estados-financieros-niif': {
    screen: 'reports',
    title: 'Estados financieros',
    steps: [
      'Para el Balance General, elige en Hasta el último día que deseas incluir. Solo cuentan comprobantes asentados hasta el cierre de ese día.',
      'Pulsa Generar Reporte y compara los saldos con los libros del mismo período.',
    ],
    example: [
      'Si los activos suman $150 millones y los pasivos $40 millones, verifica el patrimonio.',
      'La diferencia esperada es $110 millones.',
    ],
    faq: [
      [
        '¿Por qué cambia el resultado al variar la fecha?',
        'El balance muestra un corte y el resultado depende del intervalo consultado.',
      ],
    ],
  },
  'libros-oficiales-contabilidad': {
    screen: 'reports/books',
    title: 'Libros oficiales',
    steps: [
      'Selecciona Libro Auxiliar, Mayor o Diario según la revisión.',
      'Para el auxiliar escribe el código completo de una cuenta que admita movimientos, por ejemplo 110505, y define Desde y Hasta. Pulsa Consultar Libro.',
    ],
    example: [
      'Localiza el pago de una factura por su referencia en el auxiliar bancario.',
      'Comprueba la fecha, la cuenta y el importe antes de imprimir.',
    ],
    faq: [['¿Por qué falta un movimiento?', 'Confirma el período y que el comprobante esté asentado.']],
  },
  'declaraciones-tributarias-dian': {
    screen: 'taxes',
    title: 'IVA y retenciones',
    steps: [
      'Elige el formulario 300 para IVA o el 350 para retenciones y selecciona el período.',
      'Pulsa Recalcular Impuestos y concilia cada concepto con su auxiliar.',
    ],
    example: [
      'Para IVA generado de $190.000 y descontable de $70.000 compara la diferencia simple.',
      'Son $120.000 antes de otros ajustes.',
    ],
    faq: [
      [
        '¿Recalcular presenta la declaración?',
        'La revisión interna requiere validación y presentación oficial por el responsable.',
      ],
    ],
  },
  'informacion-exogena-dian': {
    screen: 'taxes',
    title: 'Información exógena',
    steps: [
      'En la sección de exógena identifica el año y el formato requerido.',
      'Verifica documentos, conceptos e importes por tercero antes de generar el archivo.',
    ],
    example: [
      'Compara dos pagos del mismo concepto por $30.000 y $50.000 para un tercero.',
      'El acumulado de prueba debe ser $80.000 si ambos cumplen los criterios.',
    ],
    faq: [
      ['¿Qué hago si falta un tercero?', 'Revisa identificación, concepto, período y reglas del formato vigente.'],
    ],
  },
  disenador: {
    screen: 'report-designer',
    title: 'Diseñar reportes',
    steps: [
      'Pulsa Diseñar Nuevo Reporte, nómbralo y elige Fuente de Datos.',
      'Usa Seleccionar Campos / Columnas para ordenar los campos y revisa filtros antes de Guardar Reporte.',
    ],
    example: [
      'Diseña una consulta de documentos con fecha, referencia e importe.',
      'Vuelve a abrir el reporte y compara una fila con el documento de origen.',
    ],
    faq: [['¿Por qué no encuentro una columna?', 'Comprueba que la fuente elegida incluya ese campo.']],
  },
  'plantillas-mapeo-datos': {
    screen: 'interfaces',
    title: 'Preparar plantillas',
    steps: [
      'En Interfaces selecciona el tipo de información que deseas incorporar.',
      'Compara encabezados, códigos y fechas con la plantilla del mismo tipo.',
    ],
    example: [
      'Comprueba que un documento con ceros iniciales se conserve como texto.',
      'El identificador debe conservar todos sus dígitos.',
    ],
    faq: [
      ['¿Sirve la plantilla de terceros para cuentas?', 'Cada tipo requiere sus propias columnas y validaciones.'],
    ],
  },
  'ingesta-masiva-lote': {
    screen: 'interfaces',
    title: 'Revisar una importación',
    steps: [
      'Selecciona el tipo y prepara un archivo pequeño de prueba sin información real.',
      'Verifica el resultado en el catálogo de destino. La pantalla envía un archivo y los servicios actuales esperan filas estructuradas. Solicita validación técnica antes de usar datos reales.',
    ],
    example: [
      'Ensaya dos cuentas de prueba con códigos únicos y compara el catálogo antes y después.',
      'Solo considera completa la carga si aparecen ambas cuentas una vez.',
    ],
    faq: [
      [
        '¿Reintento ante un error de formato?',
        'Guarda el mensaje y revisa si se creó alguna fila antes de repetir.',
      ],
    ],
  },
  'exportacion-xml-dian': {
    screen: 'taxes',
    title: 'Archivo XML de exógena',
    steps: [
      'Selecciona año y formato en Impuestos y DIAN.',
      'Descarga el XML y revisa el resultado con la herramienta oficial correspondiente.',
    ],
    example: [
      'Compara los registros del formato elegido con los terceros del período.',
      'Verifica cantidades, valores y ausencia de errores de validación.',
    ],
    faq: [['¿Descargar equivale a presentar?', 'Conserva por separado el acuse de presentación de la autoridad.']],
  },
  'webhooks-transacciones-externas': {
    screen: 'interfaces',
    title: 'Transacciones externas',
    steps: [
      'Abre la pestaña de integraciones y busca la referencia de origen.',
      'Compara estado y hora con el registro enviado por el sistema externo.',
    ],
    example: [
      'Revisa una operación con referencia de prueba EXT-12 y localiza el comprobante asociado.',
      'Comprueba que exista un solo movimiento por el importe esperado.',
    ],
    faq: [
      ['¿Qué hago si no llega confirmación?', 'Consulta el historial y confirma el resultado antes de reenviar.'],
    ],
  },
  emparejar: {
    screen: 'interfaces',
    title: 'Vincular una agencia',
    steps: [
      'En la sección de integración verifica empresa y usuario autorizados.',
      'Pulsa Activar AgenciasNew y generar código. Comparte el código solo por el canal seguro con el administrador de la agencia.',
    ],
    example: [
      'Vincula una sede de pruebas y revisa la empresa que muestra el estado de integración.',
      'Confirma el estado activo y una transacción de prueba en la empresa correcta.',
    ],
    faq: [
      [
        '¿Puedo adjuntar el código al informe?',
        'El código es confidencial. Registra únicamente la fecha y el resultado.',
      ],
    ],
  },
  'separacion-instaladores-multibase': {
    screen: 'settings',
    title: 'Seleccionar el instalador',
    steps: [
      'En Infraestructura y Base de Datos verifica el motor de la sede.',
      'Elige el paquete correspondiente y confirma la copia recuperable antes de intervenir.',
    ],
    example: [
      'Una sede utiliza SQL Server y otra PostgreSQL. Identifica cada paquete por separado.',
      'En pruebas comprueba empresa, motor y versión tras reiniciar.',
    ],
    faq: [['¿Uso el mismo instalador en ambas sedes?', 'Cada motor requiere su propio paquete.']],
  },
  'proteccion-inviolable-env': {
    screen: 'settings',
    title: 'Conservar la configuración',
    steps: [
      'Registra la empresa y el entorno sin copiar contraseñas al informe.',
      'Resguarda la configuración en un lugar seguro y verifica sus valores tras actualizar.',
    ],
    example: [
      'Actualiza una copia de pruebas y revisa la sede de destino.',
      'La empresa y la conexión deben seguir siendo las de pruebas.',
    ],
    faq: [['¿Puedo copiar la configuración de producción?', 'Usa ajustes y permisos independientes por entorno.']],
  },
  'consolidados-ddl-actualizador': {
    screen: 'settings',
    title: 'Actualizar la base',
    steps: [
      'Identifica la versión actual y el motor antes de ejecutar el paquete autorizado.',
      'Prueba primero la actualización sobre una copia y revisa el registro de incidencias.',
    ],
    example: [
      'Compara el catálogo de cuentas antes y después de aplicar la versión.',
      'Los códigos y saldos existentes deben conservarse salvo cambios previstos.',
    ],
    faq: [
      [
        '¿Qué hago si falla un paso?',
        'Detén el despliegue y entrega el registro al administrador para evaluar la recuperación.',
      ],
    ],
  },
  'servicio-windows-fallback': {
    screen: 'settings',
    title: 'Arranque en Windows',
    steps: [
      'Verifica el estado del servicio de la sede tras reiniciar.',
      'Si no inicia, pide a soporte revisar la tarea programada y comprobar que solo haya una instancia.',
    ],
    example: [
      'Reinicia un equipo de pruebas y abre el acceso de la oficina.',
      'La pantalla de acceso debe responder en la dirección configurada.',
    ],
    faq: [
      [
        '¿Inicio otra instancia si tarda?',
        'Consulta primero el estado del servicio para evitar conflictos de puerto.',
      ],
    ],
  },
  'banco-pruebas-automatizado': {
    screen: 'settings',
    title: 'Pruebas por módulo',
    steps: [
      'Identifica el módulo modificado y prepara datos de ensayo.',
      'Ejecuta sus pruebas y compara el resultado esperado con el obtenido.',
    ],
    example: [
      'En una práctica intenta guardar un asiento descuadrado.',
      'El sistema debe rechazarlo sin generar un movimiento válido.',
    ],
    faq: [
      ['¿Qué registro ante un fallo?', 'Anota versión, paso, resultado y mensaje sin incluir datos privados.'],
    ],
  },
  'suite-integral-7-capas': {
    screen: 'settings',
    title: 'Revisión integral',
    steps: [
      'Solicita el informe de las siete capas de validación de la versión.',
      'Comprueba cada fila y completa la revisión con una operación de prueba del módulo afectado.',
    ],
    example: [
      'Si la revisión de funciones pasa, consulta además un auxiliar del período de prueba.',
      'Documenta el resultado de la consulta junto con el informe.',
    ],
    faq: [
      [
        '¿Un informe correcto garantiza todos los flujos?',
        'La estructura y las operaciones requieren comprobaciones independientes.',
      ],
    ],
  },
  'garantia-aislamiento-multibase': {
    screen: 'settings',
    title: 'Validación en ambos motores',
    steps: [
      'Identifica dos entornos de prueba independientes con datos equivalentes.',
      'Repite la misma consulta en cada motor con idénticos filtros y permisos.',
    ],
    example: [
      'Compara el balance de una empresa ficticia en el mismo corte.',
      'Las cuentas y saldos deben coincidir. Registra por separado cualquier diferencia.',
    ],
    faq: [
      [
        '¿Qué pasa si solo dispongo de un motor?',
        'Indica cuál probaste y deja pendiente la verificación del otro.',
      ],
    ],
  },
};
