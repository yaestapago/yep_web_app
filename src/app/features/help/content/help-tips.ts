import type { HelpTip, HelpTipId } from './help.models';

/**
 * Textos de los íconos (i). Uno a tres frases, en el lenguaje del comerciante.
 * Mismas fuentes y reglas de voz que `help-articles.ts`.
 */
export const HELP_TIPS: Record<HelpTipId, HelpTip> = {
  // ─── Notificadores ──────────────────────────────────────────────────────────
  notificador: {
    id: 'notificador',
    title: 'Notificador',
    body: 'Es lo que le avisa a YEP que te llegó un pago: tu correo reenviando los avisos del banco, o un Android con YEP Notifyer. YEP no entra a tu banco: solo sabe lo que un notificador le cuenta.',
    article: 'que-es-un-notificador',
  },
  'notificador-tipo': {
    id: 'notificador-tipo',
    title: 'Tipo de notificador',
    body: '**Correo** es el principal: reenvías los correos del banco y no depende de ningún celular. **Teléfono** es el complemento: un Android con YEP Notifyer que lee los SMS o las notificaciones del banco.',
    article: 'que-es-un-notificador',
  },
  'notificador-estado': {
    id: 'notificador-estado',
    title: 'Estado del notificador',
    body: '**Escuchando** es lo ideal. **Con retraso** o **Fuera de línea**: el celular lleva un rato sin reportar; revisa que esté prendido y con internet. Si dice **En línea, sin…**, reporta pero no está leyendo avisos: abre YEP Notifyer y sigue su botón.',
    article: 'notificador-no-recibe',
  },
  'notificador-ultima-senal': {
    id: 'notificador-ultima-senal',
    title: 'Último latido',
    body: 'La última vez que el celular le reportó a YEP. Un celular sano reporta cada pocos minutos, aunque no te lleguen pagos. Si lleva mucho sin latido, revisa que esté prendido, con internet y con YEP Notifyer funcionando.',
    article: 'notificador-no-recibe',
  },
  'notificador-correo-alias': {
    id: 'notificador-correo-alias',
    title: 'Reenviar a',
    body: 'Es la dirección de YEP para este notificador: tu Gmail u Outlook debe reenviarle los avisos del banco. Si eliminas el notificador y creas otro, esta dirección cambia.',
    article: 'notificador-correo',
  },
  'notificador-correo-filtro': {
    id: 'notificador-correo-filtro',
    title: 'Direcciones del banco (De:)',
    body: 'Son las direcciones desde las que tu banco manda los avisos. Crea un filtro (Gmail) o una regla (Outlook) por **cada una**, con una sola dirección en cada uno, que reenvíe a tu dirección **Reenviar a**.',
    article: 'notificador-correo',
  },
  'notificador-pin-soporte': {
    id: 'notificador-pin-soporte',
    title: 'PIN de soporte',
    body: 'Abre el **Modo soporte** de YEP Notifyer (Configuración → Modo soporte) por 30 minutos, para ver reglas y datos técnicos. Es uno solo para todos los celulares, de 6 a 8 dígitos. Es solo del equipo de YEP: nunca se lo des a un cliente.',
  },
  'notificador-diagnostico': {
    id: 'notificador-diagnostico',
    title: 'Diagnóstico de escucha',
    body: 'Muestra lo último que reportó el celular: permisos, apps vigiladas y la prueba de escucha. Aquí solo se lee; los arreglos se hacen en YEP Notifyer, en **Diagnóstico de escucha**.',
    article: 'notificador-no-recibe',
  },

  // ─── Cuentas bancarias ──────────────────────────────────────────────────────
  'cuenta-bancaria': {
    id: 'cuenta-bancaria',
    title: 'Cuenta bancaria',
    body: 'La cuenta donde te llega la plata. YEP la usa para saber a qué cuenta entró cada pago; no entra a tu banco ni ve tu saldo.',
    article: 'cuentas-bancarias',
  },
  'llave-breb': {
    id: 'llave-breb',
    title: 'Llave Bre-B',
    body: 'El dato que le das a quien te paga en lugar del número de cuenta: celular, cédula, correo o un código con @. Regístralas todas, una por línea: una llave que falte puede dejar pagos por fuera.',
    article: 'cuentas-bancarias',
  },
  'cuenta-sedes': {
    id: 'cuenta-sedes',
    title: 'Sedes de la cuenta',
    body: 'Marca las sedes donde recibes pagos en esta cuenta; hace falta al menos una. Si no ves la sede que buscas, créala en Negocio → **Sedes**.',
    article: 'sedes',
  },

  // ─── Negocio ────────────────────────────────────────────────────────────────
  sede: {
    id: 'sede',
    title: 'Sede',
    body: 'Cada punto de atención de tu negocio; la primera se crea sola. Las sedes ordenan cuentas, turnos e informes, pero no deciden qué pagos ve cada empleado.',
    article: 'sedes',
  },
  'empleado-rol': {
    id: 'empleado-rol',
    title: 'Rol',
    body: '**Propietario** ve y configura todo. **Staff** (empleado) solo ve lo que el dueño le deja en **Configurar apartados** y en **Cuentas y llaves visibles**.',
    article: 'empleados-y-roles',
  },
  'empleado-apartados': {
    id: 'empleado-apartados',
    title: 'Apartados',
    body: 'Qué pantallas ve este empleado. Uno nuevo trae apagada **Tabla de ingresos**: préndela para que vea los pagos. Ojo: **Informes** trae todos los pagos del negocio.',
    article: 'empleados-y-roles',
  },
  'empleado-cuentas-visibles': {
    id: 'empleado-cuentas-visibles',
    title: 'Cuentas y llaves visibles',
    body: 'De qué cuentas y llaves ve pagos este empleado. Deja marcada **Cuenta directa** para que vea los pagos que llegan sin llave; si solo le marcas una llave, puede ver pocos pagos o ninguno.',
    article: 'empleados-y-roles',
  },
  'codigo-invitacion': {
    id: 'codigo-invitacion',
    title: 'Código y enlace para tu equipo',
    body: 'Compártelos con quien deba unirse a tu negocio. Con ellos solo se **pide** acceso: nadie entra hasta que un dueño lo aprueba en **Solicitudes**.',
    article: 'empleados-y-roles',
  },
  horario: {
    id: 'horario',
    title: 'Turnos',
    body: 'Un empleado con turnos solo recibe los WhatsApp de pago durante su turno. Los turnos no cambian qué pagos ve en el panel ni a qué hora puede entrar.',
    article: 'horarios',
  },
  'aviso-whatsapp': {
    id: 'aviso-whatsapp',
    title: 'Alertas de WhatsApp',
    body: 'Marca de qué cuentas recibe avisos cada persona; se guarda al marcar. La persona necesita su celular en su perfil, y cada pago gasta un aviso de tu cuota por cada persona que lo recibe.',
    article: 'avisos-whatsapp',
  },
  'nit-negocio': {
    id: 'nit-negocio',
    title: 'NIT del negocio',
    body: 'Solo hace falta si quieres que las cuentas de cobro de YEP salgan a nombre del negocio. Escríbelo con números y, si quieres, el dígito de verificación (900123456-7).',
    article: 'cuentas-de-cobro',
  },

  // ─── Día a día ──────────────────────────────────────────────────────────────
  'panel-estados': {
    id: 'panel-estados',
    title: 'Estado del sistema',
    body: '**En vivo** quiere decir que los pagos entran sin recargar. El estado del sistema dice si tus notificadores responden: **Operación normal**, **Con pendientes** (algo por revisar, como un notificador con retraso) o **Atención requerida** (algo necesita acción, como uno fuera de línea).',
    article: 'panel-de-control',
  },
  'evento-banco': {
    id: 'evento-banco',
    title: 'Avisos del banco',
    body: 'Cada fila es un pago que tu banco avisó por correo, SMS o notificación, y que tu notificador le pasó a YEP. Toca una fila para ver el texto original del banco. La hora es cuándo llegó el aviso a YEP.',
    article: 'panel-de-control',
  },
  comprobante: {
    id: 'comprobante',
    title: 'Comprobantes y soportes',
    body: 'Lo que respalda este pago: el aviso del banco, el comprobante (pantallazo) del cliente si lo hay, y quién lo confirmó o rechazó a mano. Un comprobante por sí solo no prueba que la plata llegó: compáralo con el aviso de tu banco.',
    article: 'validar-pago',
  },
  'evento-sin-comprobante': {
    id: 'evento-sin-comprobante',
    title: 'Sin comprobante todavía',
    body: 'Llegó el aviso del banco, pero el pago no tiene un comprobante registrado. Es lo normal: lo que vale es el aviso del banco.',
    article: 'conciliacion',
  },
  'comprobante-sin-respaldo': {
    id: 'comprobante-sin-respaldo',
    title: 'Comprobante sin aviso del banco',
    body: 'Hay un comprobante, pero YEP no ha recibido el aviso del banco de ese pago. No lo des por pagado: búscalo en la app de tu banco antes de entregar.',
    article: 'validar-pago',
  },
  duplicado: {
    id: 'duplicado',
    title: 'Comprobante duplicado',
    body: 'Este comprobante ya se usó en otro pago: puede ser el mismo pantallazo reenviado o un intento de usarlo dos veces. Revisa en tu banco antes de entregar.',
    article: 'conciliacion',
  },
  'validar-pago': {
    id: 'validar-pago',
    title: 'Validar un pago',
    body: 'Un pago se valida comparando el comprobante del cliente con el aviso de tu banco. La confianza dice cuánta evidencia lo respalda, no que la plata ya llegó. Para dejar registro, el dueño toca **Verificar** y lo confirma o lo rechaza.',
    article: 'validar-pago',
  },

  // ─── Cuenta ─────────────────────────────────────────────────────────────────
  plan: {
    id: 'plan',
    title: 'Plan',
    body: 'Define cuántas sedes, usuarios, cuentas bancarias y avisos de WhatsApp al mes tienes. Ver los pagos en el panel no tiene límite en ningún plan.',
    article: 'suscripcion',
  },
  'cuenta-de-cobro': {
    id: 'cuenta-de-cobro',
    title: 'Cuenta de cobro',
    body: 'El documento con el que YEP te cobra el siguiente periodo, por adelantado. Sale a nombre de un dueño o del negocio con su NIT. Págala antes de tu fecha de corte y repórtala con **Reportar pago**.',
    article: 'cuentas-de-cobro',
  },
};
