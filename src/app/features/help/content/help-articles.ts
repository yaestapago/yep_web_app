import type { HelpArticle, HelpArticleId, HelpCategory } from './help.models';

/**
 * Guías del Centro de ayuda. Cada afirmación sale del código (web, backend,
 * YEP Notifyer) o de la base de conocimiento de Zaira (`backend/src/assistant/knowledge/`).
 * Si cambia una pantalla o una regla, se cambia aquí también.
 *
 * Voz: tuteo, frases cortas, nombres de botones tal como salen en pantalla (en negrita).
 * Nunca prometer lo que no existe hoy (validar comprobantes con IA, «100 % seguro»).
 */

const EXPLAINER_VIDEO = {
  kind: 'video',
  src: 'assets/help/yep-explicativo.mp4',
  captions: 'assets/help/yep-explicativo.es.vtt',
  poster: 'assets/help/yep-explicativo-poster.jpg',
} as const;

const SUPPORT_WHATSAPP = '+57 310 801 9222';

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: 'empezar', title: 'Empezar', order: 1 },
  { id: 'notificadores', title: 'Notificadores', order: 2 },
  { id: 'negocio', title: 'Tu negocio', order: 3 },
  { id: 'dia-a-dia', title: 'Día a día', order: 4 },
  { id: 'cuenta', title: 'Tu cuenta', order: 5 },
];

export const HELP_ARTICLES: Record<HelpArticleId, HelpArticle> = {
  // ─── Empezar ────────────────────────────────────────────────────────────────
  'que-es-yep': {
    id: 'que-es-yep',
    category: 'empezar',
    title: '¿Qué es YEP?',
    summary:
      'YEP te avisa cuando te llega una transferencia, en el panel y por WhatsApp, sin abrir la app del banco.',
    keywords: [
      'que es yep',
      'para que sirve',
      'ya esta pago',
      'transferencias',
      'nequi',
      'bancolombia',
      'bre-b',
      'avisos de pago',
      'seguro',
      'clave del banco',
    ],
    sections: [
      {
        blocks: [
          EXPLAINER_VIDEO,
          {
            kind: 'p',
            text: 'YEP te avisa cuando a tu negocio le llega una transferencia, por ejemplo de Nequi, Bancolombia o Bre-B. La ves en **Panel de control** y, si quieres, les llega un WhatsApp a las personas que elijas.',
          },
          {
            kind: 'p',
            text: 'Así tu equipo sabe que la plata llegó sin abrir la app del banco y sin que tengas que prestar tu clave.',
          },
        ],
      },
      {
        heading: 'Cómo se entera YEP',
        blocks: [
          {
            kind: 'p',
            text: 'YEP no entra a tu banco. Lee los avisos que tu banco ya te manda (un correo, un SMS o una notificación del celular) a través de un **notificador**.',
          },
        ],
      },
      {
        heading: 'Lo que YEP no hace',
        blocks: [
          {
            kind: 'list',
            items: [
              'No recibe, no guarda y no mueve plata: el dinero llega directo a tu cuenta.',
              'No te pide usuario, clave ni códigos de tu banco.',
              'No ve tu saldo, el efectivo ni la plata que sale de tu cuenta.',
              'No genera links de pago ni códigos QR para cobrar.',
            ],
          },
          {
            kind: 'warning',
            text: 'Un aviso en YEP repite lo que dijo tu banco. Si el monto es alto o tienes dudas, confírmalo en la app de tu banco antes de entregar.',
          },
        ],
      },
    ],
    related: ['como-funciona', 'primeros-pasos', 'que-es-un-notificador'],
  },

  'como-funciona': {
    id: 'como-funciona',
    category: 'empezar',
    title: 'Cómo funciona YEP',
    summary: 'El recorrido de un pago: del aviso de tu banco a tu panel y a tu WhatsApp.',
    keywords: [
      'como funciona',
      'recorrido',
      'aviso del banco',
      'cuanto tarda',
      'tiempo real',
      'en vivo',
      'confirmado por 2 fuentes',
    ],
    sections: [
      {
        heading: 'El recorrido de un pago',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Tu cliente te transfiere a tu cuenta o a tu llave Bre-B.',
              'Tu banco te avisa como siempre: con un correo, un SMS o una notificación en el celular.',
              'Tu notificador le pasa ese aviso a YEP: tu correo lo reenvía solo, o YEP Notifyer lo lee en tu Android.',
              'YEP saca el monto, quién pagó (si el banco lo dice) y a qué cuenta llegó.',
              'El pago aparece en **Panel de control** → **Eventos de ingreso**, sin recargar, y les llega un WhatsApp a las personas que marcaste.',
            ],
          },
          {
            kind: 'p',
            text: 'El pago aparece cuando YEP recibe el aviso de tu banco. Prueba con un pago nuevo.',
          },
        ],
      },
      {
        heading: 'Las cuatro piezas',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Cuentas bancarias**: dónde te llega la plata, con tus llaves Bre-B.',
              '**Notificadores**: quién le cuenta a YEP. Empieza por el de correo.',
              '**Alertas WhatsApp**: a quién le avisa YEP.',
              '**Suscripción**: el plan que elijas según el tamaño de tu negocio.',
            ],
          },
          {
            kind: 'tip',
            text: 'Si dos notificadores avisan el mismo pago (por ejemplo, el correo y el celular), YEP lo muestra una sola vez con **Confirmado por 2 fuentes**.',
          },
        ],
      },
    ],
    related: ['que-es-yep', 'que-es-un-notificador', 'panel-de-control'],
  },

  'primeros-pasos': {
    id: 'primeros-pasos',
    category: 'empezar',
    title: 'Primeros pasos',
    summary:
      'El orden para dejar tu negocio funcionando: cuenta, notificador, prueba, alertas y equipo.',
    keywords: [
      'empezar',
      'configurar',
      'por donde empiezo',
      'que me falta',
      'checklist',
      'onboarding',
      'primer pago',
    ],
    sections: [
      {
        blocks: [
          EXPLAINER_VIDEO,
          {
            kind: 'p',
            text: 'Al crear tu negocio ya queda lista tu primera sede. Te falta esto, en este orden. Lo hace el dueño del negocio:',
          },
          {
            kind: 'steps',
            items: [
              '**Registra tu cuenta bancaria.** En Negocio → **Cuentas bancarias** toca **Nueva cuenta**, escribe el número y tus llaves Bre-B, y marca la sede.',
              '**Crea un notificador de correo.** En Negocio → **Notificadores** toca **Nuevo notificador** → **Correo**, y configura el reenvío en tu Gmail u Outlook.',
              '**Haz una prueba.** Pide que te manden un pago pequeño y mira que aparezca en **Panel de control**.',
              '**Activa las alertas de WhatsApp.** Vienen apagadas, también para ti. Se activan en Negocio → **Alertas WhatsApp**.',
              '**Suma a tu equipo**, si lo tienes: Negocio → **Empleados** → **Agregar usuario**.',
              '**Elige tu plan** en **Más opciones** → **Suscripción**. Desde $ 30.000 al mes.',
            ],
          },
          {
            kind: 'tip',
            text: 'Si tienes un Android donde te llegan los avisos del banco, puedes sumar un notificador de celular como complemento.',
          },
          {
            kind: 'warning',
            text: 'Hacer los pasos no prueba que todo quedó bien. Lo confirma un pago real que aparezca en el panel.',
          },
        ],
      },
      {
        heading: 'Cuánto toma',
        blocks: [
          {
            kind: 'p',
            text: 'El tiempo depende de cómo recibas los avisos del banco. Si usas Gmail, cuenta con la espera para que el equipo de YEP apruebe tu dirección de reenvío.',
          },
        ],
      },
    ],
    related: [
      'cuentas-bancarias',
      'notificador-correo',
      'avisos-whatsapp',
      'empleados-y-roles',
      'suscripcion',
    ],
  },

  // ─── Notificadores ──────────────────────────────────────────────────────────
  'que-es-un-notificador': {
    id: 'que-es-un-notificador',
    category: 'notificadores',
    title: '¿Qué es un notificador?',
    summary:
      'Es lo que le avisa a YEP que te llegó un pago. Hay de correo y de celular Android.',
    keywords: [
      'notificador',
      'notifier',
      'correo o celular',
      'yep notifyer',
      'iphone',
      'android',
      'cual elijo',
      'tipo de notificador',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'YEP no entra a tu banco: solo sabe lo que un notificador le cuenta. Hoy puedes crear dos tipos en **Nuevo notificador**:',
          },
          {
            kind: 'list',
            items: [
              '**Correo**, el principal: reenvías los correos de pago de tu banco a una dirección que te da YEP. No depende de ningún celular y sirve aunque tengas iPhone.',
              '**Teléfono**, el complemento: un celular Android con la app **YEP Notifyer**, que lee los SMS o las notificaciones del banco en ese celular.',
            ],
          },
        ],
      },
      {
        heading: '¿Cuál elijo?',
        blocks: [
          {
            kind: 'list',
            items: [
              'Empieza por **Correo** si tu banco te manda un correo por cada pago. Es el más estable.',
              'Suma **Teléfono** si tu banco no manda correo, o para pagos de Nequi a Nequi.',
              'Puedes tener los dos: si avisan el mismo pago, YEP lo cuenta una sola vez.',
              'Al elegir **Correo**, la ventana te dice qué bancos son compatibles.',
            ],
          },
          {
            kind: 'warning',
            text: 'En iPhone no hay notificador de celular: Apple no deja que una app lea los avisos de otras. Con iPhone, usa el de correo.',
          },
        ],
      },
      {
        heading: 'Bueno saber',
        blocks: [
          {
            kind: 'list',
            items: [
              'Al crear el notificador eliges qué cuentas escucha. Si una cuenta no está marcada en ningún notificador, sus pagos no entran.',
              'Solo el dueño ve y maneja **Notificadores**.',
              'Los planes no ponen un tope de notificadores.',
            ],
          },
        ],
      },
    ],
    related: [
      'notificador-correo',
      'notificador-celular',
      'notificador-escritorio',
      'notificador-no-recibe',
    ],
  },

  'notificador-celular': {
    id: 'notificador-celular',
    category: 'notificadores',
    title: 'Notificador de celular (Android)',
    summary: 'Conecta un Android con YEP Notifyer para que lea los avisos de tu banco.',
    keywords: [
      'celular',
      'telefono',
      'android',
      'yep notifyer',
      'emparejar',
      'codigo de 6 digitos',
      'permisos',
      'acceso a notificaciones',
      'xiaomi',
      'redmi',
      'tecno',
      'bateria',
      'sms',
      'conversaciones',
    ],
    sections: [
      {
        heading: 'Qué necesitas',
        blocks: [
          {
            kind: 'list',
            items: [
              'Un celular **Android** donde te lleguen los SMS o las notificaciones del banco. En iPhone no funciona.',
              'La app **YEP Notifyer**. Hoy se pide al equipo de YEP por WhatsApp.',
              'Al menos una cuenta activa en **Cuentas bancarias**.',
              'Que el celular quede prendido y con internet. No hace falta dejar la app abierta: escucha en segundo plano.',
            ],
          },
        ],
      },
      {
        heading: 'En la web',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Notificadores** → **Nuevo notificador** y elige **Teléfono**.',
              'Ponle un nombre, por ejemplo Caja principal.',
              'En **Cuentas a monitorear** marca la cuenta. Deja marcadas **Cuenta directa** y tus llaves.',
              'Toca **Crear notificador**. Junto al nombre aparece un código de 6 dígitos.',
            ],
          },
          {
            kind: 'tip',
            text: 'El código se oculta al minuto, pero no se vence. Lo vuelves a ver en la tarjeta con **Más acciones** → **Emparejar**.',
          },
        ],
      },
      {
        heading: 'En el celular',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Abre YEP Notifyer, escribe el código y toca **Emparejar**. Si ya tienes otro negocio en la app, primero toca **Agregar emparejamiento**.',
              'En Xiaomi, Redmi, Poco, TECNO, Infinix o itel toca **Activar ahora** y prende el inicio automático de YEP Notifyer.',
              'Toca **Abrir ajustes** (y **Acepto y continúo** si aparece) y prende YEP Notifyer en **Acceso a notificaciones**.',
              'Permite los **Avisos de YEP** y la batería **Sin restricciones** cuando la app te los pida.',
              'Si tu banco te avisa por SMS y la app muestra **Activar Conversaciones**, tócalo. En Android 15 o más nuevo, guarda el contacto del banco: engranaje → **SMS del banco** → **Guardar contacto**.',
            ],
          },
        ],
      },
      {
        heading: 'Comprueba que quedó',
        blocks: [
          {
            kind: 'list',
            items: [
              'En la app: **Diagnóstico de escucha** → **Probar ahora**. Debe decir «La escucha funciona».',
              'En la web: la tarjeta del notificador debe decir **Escuchando**.',
              'La prueba de verdad: tu próximo pago debe aparecer en el panel.',
            ],
          },
          {
            kind: 'warning',
            text: 'Algunas marcas cierran las apps para ahorrar batería, sobre todo Xiaomi, Redmi, Poco, TECNO, Infinix e itel. Si los pagos llegan solo cuando abres la app, revisa el inicio automático y la batería.',
          },
        ],
      },
    ],
    related: ['que-es-un-notificador', 'notificador-no-recibe', 'notificador-correo'],
  },

  'notificador-escritorio': {
    id: 'notificador-escritorio',
    category: 'notificadores',
    title: 'Notificador de escritorio (Windows)',
    summary:
      'Ya no se pueden crear notificadores de computador. Para el computador, usa el de correo.',
    keywords: [
      'escritorio',
      'computador',
      'pc',
      'windows',
      'phone link',
      'vinculo con windows',
      'desktop',
      'iphone',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'El notificador de escritorio es una app de Windows que lee las notificaciones del celular reflejadas en el computador con Vínculo con Windows (Phone Link). Hoy **no se puede crear uno nuevo**: en **Nuevo notificador** solo salen **Correo** y **Teléfono**.',
          },
          {
            kind: 'p',
            text: 'Si quieres que los pagos lleguen sin depender de un celular, usa el **notificador de correo**: se configura una vez en tu correo y no hace falta dejar el computador prendido.',
          },
          {
            kind: 'tip',
            text: 'Para **ver** tus pagos en el computador no necesitas ningún notificador: entra a YEP desde el navegador y abre **Panel de control**.',
          },
        ],
      },
      {
        heading: 'Si ya tienes uno funcionando',
        blocks: [
          {
            kind: 'list',
            items: [
              'Sigue apareciendo en **Notificadores** con el ícono de monitor, y lo puedes pausar, editar o eliminar.',
              'Necesita Windows, Vínculo con Windows enlazado a tu celular y la app abierta. Lo que llega con la app cerrada no se recupera: deja activado **Iniciar con Windows**.',
              'Con iPhone, la conexión por Bluetooth se corta con facilidad. Es mejor el de correo.',
              'Si tienes dudas con esa app, escríbele al soporte de YEP.',
            ],
          },
        ],
      },
    ],
    related: ['notificador-correo', 'que-es-un-notificador'],
  },

  'notificador-correo': {
    id: 'notificador-correo',
    category: 'notificadores',
    title: 'Notificador de correo',
    summary:
      'Reenvía los correos de pago de tu banco a YEP. Es el principal y no depende de ningún celular.',
    keywords: [
      'correo',
      'email',
      'reenviar',
      'reenviar a',
      'alias',
      'gmail',
      'outlook',
      'hotmail',
      'correo remitente',
      'filtro',
      'cuenta directa',
      'requiere cuenta compatible',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'Sirve si tu banco te manda un correo por cada pago que recibes. Funciona con Gmail, Outlook o Hotmail, y aunque tengas iPhone. Se configura una vez, en un computador.',
          },
        ],
      },
      {
        heading: 'Tres direcciones que no son lo mismo',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Correo remitente**: tu correo, el que recibe los avisos del banco.',
              '**De:** las direcciones del banco. Salen en la tarjeta del notificador y van en tus filtros o reglas.',
              '**Reenviar a**: copia la dirección completa que ves en la tarjeta, incluido lo que viene después del signo +.',
            ],
          },
        ],
      },
      {
        heading: 'Crea el notificador',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Notificadores** → **Nuevo notificador**. **Correo** viene elegido.',
              'Ponle un **Nombre del notificador**.',
              'En **Correo remitente** escribe tu correo, no el del banco.',
              'En **Cuenta bancaria del correo** marca la cuenta y deja marcadas **Cuenta directa** y todas las llaves.',
              'Toca **Crear notificador**. En su tarjeta quedan tu dirección **Reenviar a** y las direcciones **De:** del banco, cada una con su botón de copiar.',
            ],
          },
          {
            kind: 'p',
            text: 'Si **Correo** dice **Requiere cuenta compatible**, te falta una cuenta activa de un banco con avisos por correo. La misma opción te dice cuáles sirven.',
          },
        ],
      },
      {
        heading: 'Configura tu correo',
        blocks: [
          {
            kind: 'p',
            text: 'Ahora haz que tu correo reenvíe solo los avisos del banco a tu dirección **Reenviar a**. Sigue la guía que corresponda, [Reenvío desde Gmail](/help/correo-gmail) o [Reenvío desde Outlook, Hotmail y otros correos](/help/correo-outlook).',
          },
          {
            kind: 'tip',
            text: 'Haz un filtro o regla por **cada** dirección **De:** de la tarjeta, con una sola dirección en cada uno. Si falta una, se pierden los pagos que lleguen desde esa dirección.',
          },
          {
            kind: 'warning',
            text: 'Nunca reenvíes todo tu correo a YEP: solo los avisos del banco.',
          },
        ],
      },
      {
        heading: 'Pruébalo',
        blocks: [
          {
            kind: 'p',
            text: 'Pide que te manden un pago pequeño. Cuando YEP reciba el aviso reenviado, el pago aparecerá en **Panel de control** → **Eventos de ingreso**. Usa un pago nuevo para probar tus filtros.',
          },
          {
            kind: 'warning',
            text: 'Si eliminas el notificador y creas otro, tu dirección **Reenviar a** cambia y tendrás que actualizarla en tus filtros o reglas. Para corregir el correo o las cuentas usa **Editar**: así la dirección no cambia.',
          },
        ],
      },
    ],
    related: ['correo-gmail', 'correo-outlook', 'notificador-no-recibe', 'cuentas-bancarias'],
  },

  'correo-gmail': {
    id: 'correo-gmail',
    category: 'notificadores',
    title: 'Reenvío desde Gmail',
    summary:
      'Agrega tu dirección de YEP en Gmail y crea un filtro por cada dirección del banco.',
    keywords: [
      'gmail',
      'google',
      'filtro',
      'reenvio',
      'direccion de reenvio',
      'verificar',
      'confirmacion de reenvio',
      'reenviarlo a',
      'forwarding',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'Necesitas el notificador de correo ya creado. Hazlo en un computador, con YEP y Gmail abiertos en dos pestañas: la app de Gmail del celular no tiene estas opciones.',
          },
        ],
      },
      {
        heading: '1. Agrega tu dirección de YEP',
        blocks: [
          {
            kind: 'steps',
            items: [
              'En Gmail, toca el engranaje → **Ver todos los ajustes** → pestaña **Reenvío y correo POP/IMAP**.',
              'Toca **Añadir una dirección de reenvío** (en tu Gmail puede decir **Agregar**), pega tu dirección **Reenviar a** y toca **Siguiente**.',
              'Google te pide comprobar que eres tú, con huella, PIN u otro dispositivo. Es de Google, no de YEP. Luego toca **Continuar** y **Aceptar**.',
              'Junto a tu dirección queda **Verificar**. El correo de confirmación no te llega a ti: le llega a YEP y una persona del equipo lo aprueba. No tienes que escribir ningún código.',
            ],
          },
          {
            kind: 'warning',
            text: 'No actives **Reenviar una copia del correo entrante**. Deja **Inhabilitar el reenvío**: los filtros funcionan así, y lo otro mandaría todo tu correo a YEP.',
          },
        ],
      },
      {
        heading: '2. Crea los filtros',
        blocks: [
          {
            kind: 'p',
            text: 'Cuando ya no diga **Verificar** (recarga Gmail de vez en cuando), crea un filtro por cada dirección **De:** de la tarjeta del notificador:',
          },
          {
            kind: 'steps',
            items: [
              'En la barra **Buscar correo**, toca el ícono de la derecha, **Mostrar opciones de búsqueda**.',
              'En **De** pega una sola dirección del banco y toca **Crear filtro**.',
              'Marca solo **Reenviarlo a:**, elige tu dirección de YEP y toca **Crear filtro**. No marques **Eliminar** ni **Saltar Recibidos**.',
              'Repite con cada dirección **De:**. Si son 3, son 3 filtros.',
            ],
          },
          {
            kind: 'tip',
            text: 'Revisa en **Filtros y direcciones bloqueadas**: debe haber una fila por cada dirección del banco, cada una reenviando a tu dirección de YEP.',
          },
        ],
      },
      {
        heading: 'Dudas comunes',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Sigue diciendo Verificar**: la aprobación la hace una persona, sin un tiempo fijo. Si ya esperaste, toca **Reenviar correo electrónico** y escríbele al soporte de YEP. No agregues la dirección otra vez.',
              '**«Reenviarlo a:» no ofrece mi dirección**: todavía no la aprueban.',
              '**«No se reenviará el correo anterior»**: es normal. Los filtros solo actúan con los correos nuevos.',
              '**Gmail de empresa sin opción de reenvío**: el administrador de ese correo la tiene apagada. Lo cambia esa persona.',
              '**Mientras esperas la aprobación**: puedes reenviar a mano los avisos a tu dirección **Reenviar a**.',
            ],
          },
        ],
      },
    ],
    related: ['notificador-correo', 'correo-outlook', 'notificador-no-recibe'],
  },

  'correo-outlook': {
    id: 'correo-outlook',
    category: 'notificadores',
    title: 'Reenvío desde Outlook, Hotmail y otros correos',
    summary:
      'Crea una regla de reenvío por cada dirección del banco en Outlook o Hotmail. No hay que esperar aprobación.',
    keywords: [
      'outlook',
      'hotmail',
      'live',
      'microsoft',
      'regla',
      'reglas',
      'reenviar a',
      'yahoo',
      'icloud',
      'correo de empresa',
      '550 5.7.520',
      'otros correos',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'Outlook y Hotmail se configuran igual, en outlook.live.com desde un computador. Necesitas el notificador de correo ya creado. Aquí no hay que esperar ninguna aprobación ni llega correo de confirmación.',
          },
        ],
      },
      {
        heading: 'Crea las reglas',
        blocks: [
          {
            kind: 'steps',
            items: [
              'En Outlook, toca el engranaje → **Correo** → **Reglas** → **Agregar regla**.',
              'Ponle el nombre que quieras, por ejemplo Bancolombia 1.',
              'En **Agregar una condición** elige **De** y pega una sola dirección **De:** del banco.',
              'En **Agregar una acción** baja hasta **Distribución** y elige **Reenviar a**. Pega tu dirección **Reenviar a** de YEP; no elijas un contacto sugerido.',
              'Si quieres que Outlook aplique tus otras reglas al mismo correo, desmarca **Detener el procesamiento de más reglas**. Toca **Guardar**.',
              'Repite con cada dirección **De:** de la tarjeta: una regla por dirección.',
            ],
          },
        ],
      },
      {
        heading: 'Evita estos errores',
        blocks: [
          {
            kind: 'list',
            items: [
              'No uses **Reenvío e IMAP**: reenviaría todo tu correo a YEP. Se hace en **Reglas**.',
              'No uses **Reenviar como datos adjuntos**: YEP lee el texto del correo.',
              'No metas varias direcciones en una regla con **Agregar otra condición**: Outlook exige que se cumplan todas y la regla no funcionaría.',
              'Si otra regla que coincide con el aviso detiene el procesamiento, puedes poner la de YEP antes y dejarla seguir con las demás.',
            ],
          },
        ],
      },
      {
        heading: 'Correo de empresa (Microsoft 365)',
        blocks: [
          {
            kind: 'p',
            text: 'Si te llega un rechazo con el código **550 5.7.520** o «Your organization does not allow external forwarding», tu empresa no permite reenviar correos hacia afuera. YEP no puede cambiarlo. Tus opciones:',
          },
          {
            kind: 'list',
            items: [
              'Pedirle al administrador de tu correo que lo permita.',
              'Que el banco te avise a un Gmail, Outlook o Hotmail personal, y configurar ese.',
              'Usar un notificador de celular, si tienes Android.',
            ],
          },
        ],
      },
      {
        heading: 'Otros correos (Yahoo, iCloud y demás)',
        blocks: [
          {
            kind: 'p',
            text: 'No tenemos un paso a paso probado para otros correos. Lo que aplica en cualquiera: crea un filtro o regla por cada dirección del banco que reenvíe **solo** esos correos a tu dirección **Reenviar a**. Luego pruébalo con un pago real y, si no aparece, escríbele al soporte de YEP.',
          },
        ],
      },
    ],
    related: ['notificador-correo', 'correo-gmail', 'notificador-no-recibe'],
  },

  'notificador-no-recibe': {
    id: 'notificador-no-recibe',
    category: 'notificadores',
    title: 'No me llegan los pagos',
    summary: 'Lista para revisar cuando un pago no aparece en YEP, por correo o por celular.',
    keywords: [
      'no llega',
      'no aparece',
      'falta un pago',
      'no funciona',
      'fuera de linea',
      'con retraso',
      'sin escuchar',
      'verificar',
      'spam',
      'reconectar',
      'diagnostico',
      'problema',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'Revisa en orden y para en lo primero que encuentres. Mientras tanto, confirma en la app de tu banco: que no aparezca en YEP no quiere decir que no te pagaron.',
          },
        ],
      },
      {
        heading: 'Primero',
        blocks: [
          {
            kind: 'list',
            items: [
              '¿Es dinero **recibido**? YEP no registra la plata que sale de tu cuenta.',
              '¿Es un pago **nuevo**, hecho después de configurar? Los avisos viejos no entran solos.',
              '¿Te llegó el aviso del banco (correo, SMS o notificación)? Si tu banco no avisó, YEP no tiene nada que leer.',
              '¿Revisaste los filtros de **Eventos de ingreso**: **Todos**, **Todo origen**, **Todo banco** y la búsqueda?',
              '¿Tu negocio está al día con YEP? Con el negocio bloqueado no ves los pagos, aunque YEP los sigue guardando.',
              '¿La cuenta está activa en **Cuentas bancarias** y marcada en el notificador, con **Cuenta directa** y todas tus llaves?',
            ],
          },
        ],
      },
      {
        heading: 'Si usas correo',
        blocks: [
          {
            kind: 'list',
            items: [
              'En Gmail, en **Reenvío y correo POP/IMAP** ya no debe decir **Verificar**.',
              'Debe haber un filtro (Gmail) o una regla (Outlook) por **cada** dirección **De:** de la tarjeta.',
              'Cada filtro o regla debe reenviar a tu dirección **Reenviar a** de hoy. Si recreaste el notificador, cambió.',
              'Mira si el correo del banco cayó en spam.',
              'Prueba a mano: reenvía a tu dirección **Reenviar a** el correo de un pago que no esté en el panel. Si aparece, YEP recibe bien y el problema está en tus filtros o reglas.',
            ],
          },
        ],
      },
      {
        heading: 'Qué dice el estado del dispositivo',
        blocks: [
          {
            kind: 'list',
            items: [
              '**En línea**: el dispositivo reportó hace poco. **Escuchando**: además está leyendo avisos.',
              'Por defecto, **Con retraso** aparece tras 5 minutos sin señal y **Fuera de línea** tras 15. Los tiempos pueden variar según el equipo. **Con retraso** también puede indicar un problema de escucha en Android.',
              'Si usas un notificador de escritorio, revisa la conexión de Windows y que **Vínculo con Windows** siga conectado al celular.',
            ],
          },
        ],
      },
      {
        heading: 'Si usas el celular',
        blocks: [
          {
            kind: 'list',
            items: [
              'La tarjeta en **Notificadores** dice **Inactivo**: prende el interruptor.',
              'Dice **Sin dispositivo**: falta emparejar. **Más acciones** → **Emparejar** y escribe el código en YEP Notifyer.',
              'Dice **Fuera de línea** o **Con retraso**: revisa que el celular esté prendido y con internet, y abre YEP Notifyer.',
              'Dice **En línea, sin acceso a notificaciones**: en la app toca **Reconectar**, o apaga y prende YEP Notifyer en Acceso a notificaciones.',
              'Dice **En línea, sin escuchar**: en la app abre **Diagnóstico de escucha** y toca **Iniciar**.',
              'Dice **En línea, sin acceso a los SMS**: en la app toca **Activar Conversaciones**.',
              'La app dice que Android está ocultando los SMS del banco: toca **Arreglar** y guarda el contacto del banco.',
              'Los pagos llegan solo cuando abres la app: tu celular la está cerrando. Activa el inicio automático y la batería **Sin restricciones**.',
            ],
          },
        ],
      },
      {
        heading: 'Si nada funciona',
        blocks: [
          {
            kind: 'p',
            text: `Si usas celular, en la app abre **Diagnóstico de escucha** y toca **Enviar a YEP**. Luego escríbele al soporte de YEP por WhatsApp, ${SUPPORT_WHATSAPP}, con el monto y la hora del pago.`,
          },
          {
            kind: 'warning',
            text: 'Arreglar la configuración sirve para los pagos que vengan. Los avisos que no llegaron mientras tanto no entran solos.',
          },
        ],
      },
    ],
    related: ['notificador-correo', 'notificador-celular', 'correo-gmail', 'correo-outlook'],
  },

  // ─── Negocio ────────────────────────────────────────────────────────────────
  'cuentas-bancarias': {
    id: 'cuentas-bancarias',
    category: 'negocio',
    title: 'Cuentas bancarias y llaves Bre-B',
    summary:
      'Registra las cuentas donde te pagan y sus llaves Bre-B, para saber a qué cuenta llegó cada pago.',
    keywords: [
      'cuenta bancaria',
      'nueva cuenta',
      'llave',
      'llaves bre-b',
      'breb',
      'numero de cuenta',
      'nequi',
      'daviplata',
      'tipo de cuenta',
      'desactivar cuenta',
      'limite del plan',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'YEP usa tus cuentas para saber a qué cuenta llegó cada pago. No entra a tu banco con estos datos, y en las tablas solo muestra los últimos 4 dígitos.',
          },
        ],
      },
      {
        heading: 'Agregar una cuenta',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Cuentas bancarias** → **Nueva cuenta**.',
              'Elige el **Banco** y escribe el **Número de cuenta** completo. En Nequi o Daviplata suele ser el celular de la cuenta.',
              '**Nombre visible (opcional)** es un apodo, y **Titular (opcional)** también se puede dejar vacío.',
              'En **Llaves Bre-B** escribe todas las llaves de esa cuenta, una por línea. Hace falta al menos una.',
              'Revisa el **Tipo**: las opciones cambian según el banco.',
              'Marca la sede en **Sedes** y toca **Crear cuenta**.',
            ],
          },
        ],
      },
      {
        heading: 'Llaves Bre-B',
        blocks: [
          {
            kind: 'p',
            text: 'La llave es el dato que le das a quien te paga en vez del número de cuenta: tu celular, tu cédula, un correo o un código que empieza por @. Se crea en tu banco, no en YEP.',
          },
          {
            kind: 'p',
            text: 'Escríbela como te la dio el banco. Para comparar, YEP no tiene en cuenta el @, las mayúsculas ni los espacios.',
          },
          {
            kind: 'tip',
            text: 'Registra **todas** tus llaves. Una llave que falte puede dejar pagos por fuera de un notificador o de lo que ve un empleado.',
          },
        ],
      },
      {
        heading: 'Bueno saber',
        blocks: [
          {
            kind: 'list',
            items: [
              'Que un banco salga en la lista no quiere decir que tenga avisos por correo. Al crear el notificador ves qué bancos son compatibles.',
              'Una cuenta no se borra: se apaga con **Más acciones** → **Desactivar**.',
              'Cada plan tiene un tope de cuentas bancarias. Si llegas al tope, verás **Limite del plan**.',
              'Una cuenta nueva no entra sola a tus notificadores ni a tus alertas de WhatsApp: márcala en cada uno.',
            ],
          },
        ],
      },
    ],
    related: ['notificador-correo', 'sedes', 'avisos-whatsapp'],
  },

  sedes: {
    id: 'sedes',
    category: 'negocio',
    title: 'Sedes',
    summary:
      'Tu negocio ya trae una sede. Crea más si tienes varios puntos y tu plan lo permite.',
    keywords: [
      'sede',
      'sedes',
      'sucursal',
      'punto de venta',
      'nueva sede',
      'ubicacion',
      'limite de sedes',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'La primera sede se crea sola con tu negocio, con su mismo nombre. No tienes que hacer nada para empezar.',
          },
        ],
      },
      {
        heading: 'Crear otra sede',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Sedes** → **Nueva sede**.',
              'Solo el **Nombre** es obligatorio. Ciudad, teléfono y dirección son opcionales.',
              'Toca **Crear sede**.',
            ],
          },
          {
            kind: 'p',
            text: 'Si sale «Alcanzaste el limite de sedes de tu plan», sube de plan o pide sedes adicionales en **Más opciones** → **Suscripción**.',
          },
        ],
      },
      {
        heading: 'Para qué sirven',
        blocks: [
          {
            kind: 'list',
            items: [
              'Cada cuenta bancaria se asocia a una o más sedes.',
              'A cada empleado le asignas sedes, y sus turnos en **Horarios** son por sede.',
              'En **Informes** puedes filtrar por sede.',
              'Una sede no se borra: **Más acciones** → **Desactivar**. Las inactivas no gastan cupo del plan.',
            ],
          },
          {
            kind: 'warning',
            text: 'La sede **no** separa los pagos que ve cada empleado: eso se decide en **Cuentas y llaves visibles**. Para separar pagos por sede, cada sede necesita su propia cuenta o llave.',
          },
          {
            kind: 'tip',
            text: 'Los pagos que llegan por correo suelen quedar sin sede. Para un informe completo, elige **Todas las sedes**.',
          },
        ],
      },
    ],
    related: ['cuentas-bancarias', 'empleados-y-roles', 'horarios'],
  },

  'empleados-y-roles': {
    id: 'empleados-y-roles',
    category: 'negocio',
    title: 'Empleados y roles',
    summary: 'Invita a tu equipo, aprueba su acceso y decide qué ve cada persona.',
    keywords: [
      'empleado',
      'empleados',
      'staff',
      'propietario',
      'dueño',
      'rol',
      'invitar',
      'agregar usuario',
      'solicitudes',
      'aprobar',
      'apartados',
      'tabla de ingresos',
      'cuentas y llaves visibles',
      'codigo del negocio',
    ],
    sections: [
      {
        heading: 'Roles',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Propietario** (dueño): ve todo y configura el negocio, la suscripción y las cuentas de cobro.',
              '**Staff** (empleado): solo ve lo que el dueño le deja: **Panel de control**, **Datos del negocio** e **Informes**.',
            ],
          },
        ],
      },
      {
        heading: 'Agregar un empleado',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Empleados** → **Agregar usuario**.',
              'Toca **Copiar link** y envíale el link de registro, o muéstrale el código QR.',
              'La persona crea su cuenta con ese link. Si ya tiene cuenta en YEP, abre el link y toca **Inicia sesión**.',
              'Aprueba su solicitud en Negocio → **Solicitudes** → **Aprobar**.',
              'Para que vea los pagos: en **Empleados** → **Más acciones** → **Configurar apartados**, prende **Tabla de ingresos** y toca **Guardar apartados**.',
            ],
          },
          {
            kind: 'warning',
            text: 'YEP no avisa cuando llega una solicitud ni cuando la apruebas. Coordínenlo entre ustedes.',
          },
        ],
      },
      {
        heading: 'Qué ve cada empleado',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Configurar apartados**: qué pantallas ve. Un empleado nuevo trae apagadas **Tabla de ingresos**, **Total capturado**, **Gráficas**, **Datos del negocio** e **Informes**.',
              '**Cuentas y llaves visibles** (ícono de campana en su fila): de qué cuentas y llaves ve pagos. Por defecto ve todas. Deja marcada **Cuenta directa** para que vea los pagos que llegan sin llave.',
              '**Editar**: cambia el **Rol** y las **Sedes asignadas**.',
              '**Más acciones** → **Quitar**: le quita el acceso al negocio.',
            ],
          },
          {
            kind: 'tip',
            text: '**Informes** incluye los movimientos del rango y la sede que elija el empleado, sin aplicar **Cuentas y llaves visibles**. Actívalo si puede consultar esos movimientos.',
          },
          {
            kind: 'p',
            text: 'Cada persona cuenta como usuario de tu plan, también el dueño. Los WhatsApp de pago se eligen aparte, en **Alertas WhatsApp**.',
          },
        ],
      },
    ],
    related: ['horarios', 'avisos-whatsapp', 'sedes'],
  },

  horarios: {
    id: 'horarios',
    category: 'negocio',
    title: 'Horarios y turnos',
    summary:
      'Programa los turnos de tu equipo: un empleado con turnos solo recibe los WhatsApp de pago en su turno.',
    keywords: ['horario', 'horarios', 'turno', 'turnos', 'jornada', 'nuevo turno', 'empleado'],
    sections: [
      {
        heading: 'Crear un turno',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Horarios** → **Nuevo turno**, o toca una franja de la grilla.',
              'Elige **Sede** y **Empleado**.',
              'Elige los días. El turno se repite cada semana.',
              'Usa una plantilla rápida (**Mañana**, **Tarde** o **Jornada completa**) o pon **Hora inicio** y **Hora fin**.',
              'Toca **Crear turno**.',
            ],
          },
        ],
      },
      {
        heading: 'Para qué sirven',
        blocks: [
          {
            kind: 'list',
            items: [
              'Un empleado con turnos solo recibe los WhatsApp de pago durante su turno. Sin turnos, le llegan siempre.',
              'Si un pago entra fuera de su turno, ese aviso no le llega después.',
              'Los turnos del dueño no le apagan sus avisos.',
            ],
          },
        ],
      },
      {
        heading: 'Lo que no hacen',
        blocks: [
          {
            kind: 'list',
            items: [
              'No controlan a qué hora entra al panel.',
              'No cambian qué pagos ve.',
              'No registran asistencia ni nómina.',
            ],
          },
          {
            kind: 'tip',
            text: 'Los turnos van en hora de Colombia. Uno de noche, como 22:00 a 06:00, se pone normal. Una persona no puede tener turnos que se crucen, y solo se le ponen turnos en sus sedes asignadas.',
          },
        ],
      },
    ],
    related: ['avisos-whatsapp', 'empleados-y-roles', 'sedes'],
  },

  'avisos-whatsapp': {
    id: 'avisos-whatsapp',
    category: 'negocio',
    title: 'Alertas de pago por WhatsApp',
    summary: 'Elige quién recibe un WhatsApp por cada pago y de qué cuentas.',
    keywords: [
      'whatsapp',
      'alertas',
      'avisos',
      'notificaciones',
      'celular',
      'cuota',
      'comprar whatsapp',
      'no me llega el whatsapp',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'YEP le puede avisar cada pago por WhatsApp a las personas de tu negocio que elijas. Vienen apagadas: nadie las recibe hasta que el dueño las activa, ni siquiera el dueño.',
          },
        ],
      },
      {
        heading: 'Activarlas',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Cada persona pone su celular en su perfil: **Más opciones** → **Configuración** → **Perfil de usuario** → **Editar** → **Celular**. Sin celular no le llega nada, y la casilla no muestra error.',
              'El dueño va a Negocio → **Alertas WhatsApp** y abre la tarjeta de la persona.',
              'Marca las cuentas de las que quiere avisos. Para afinar, marca también llaves Bre-B (primero la cuenta).',
              'Se guarda solo al marcar. La tarjeta muestra cuántas cuentas tiene, por ejemplo 1 de 2 cuentas.',
            ],
          },
          {
            kind: 'p',
            text: 'No hay mensaje de prueba: la prueba es el próximo pago.',
          },
        ],
      },
      {
        heading: 'Qué trae el aviso',
        blocks: [
          {
            kind: 'p',
            text: 'De dónde vino (correo o celular), el banco, el monto, quién pagó si el banco lo dice, los últimos 4 dígitos de la cuenta y la llave o referencia. El texto es fijo.',
          },
        ],
      },
      {
        heading: 'Cuota de WhatsApp',
        blocks: [
          {
            kind: 'list',
            items: [
              'Cada intento de aviso gasta un cupo por cada número de WhatsApp distinto.',
              'La cuota va por mes calendario. Al agotarla, YEP usa tus recargas. Si se acaba el saldo, sigues viendo los pagos en el panel.',
              'Puedes comprar más en **Más opciones** → **Suscripción** → **Solicitudes de cambio de plan** → **Comprar notificaciones WhatsApp**.',
            ],
          },
        ],
      },
      {
        heading: 'Bueno saber',
        blocks: [
          {
            kind: 'list',
            items: [
              'Un empleado con turnos en **Horarios** solo recibe avisos durante su turno.',
              'Una cuenta nueva no entra sola: márcala.',
              'Si eliges llaves, sigues recibiendo los pagos directos. La selección se aplica a los pagos con llave. Hoy la configuración de una cuenta con llaves incluye avisos de al menos una llave.',
              'Lo que un empleado recibe por WhatsApp y lo que ve en el panel se configuran por separado.',
              'Los avisos que no salieron (por cuota agotada o negocio bloqueado) no se reenvían después.',
            ],
          },
          {
            kind: 'warning',
            text: 'El WhatsApp repite lo que avisó el banco. Si el monto es alto o tienes dudas, confírmalo en la app de tu banco antes de entregar.',
          },
        ],
      },
    ],
    related: ['empleados-y-roles', 'horarios', 'suscripcion'],
  },

  // ─── Día a día ──────────────────────────────────────────────────────────────
  'panel-de-control': {
    id: 'panel-de-control',
    category: 'dia-a-dia',
    title: 'Panel de control',
    summary: 'Dónde ves en vivo los pagos que te van llegando y el estado de tus notificadores.',
    keywords: [
      'panel',
      'dashboard',
      'eventos de ingreso',
      'pagos',
      'total capturado',
      'pendientes',
      'por revisar',
      'estado del sistema',
      'en vivo',
      'voz',
      'lectura en voz alta',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: '**Panel de control** está arriba en el menú lateral. Muestra en vivo los pagos que tu banco avisó: no hace falta recargar. El chip **En vivo** dice que está conectado; si dice **Reconectando**, espera un momento o recarga la página.',
          },
        ],
      },
      {
        heading: 'Sus partes',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Números de arriba**: **Total capturado**, **Eventos detectados**, **Transacciones recibidas**, **Pendientes** y **Rechazadas**. Dependen del rango de fechas. Toca uno para ver su detalle.',
              '**Eventos de ingreso**: cada fila reúne los avisos asociados a un pago o muestra un aviso pendiente de asociar. El más nuevo va arriba. Abre el detalle para ver el texto disponible.',
              '**Estado del sistema**: si hay novedades en tus notificadores o en los avisos que recibe YEP.',
              '**Gráficas**: cuánto y cuándo te pagan.',
            ],
          },
        ],
      },
      {
        heading: 'Cómo leer una fila',
        blocks: [
          {
            kind: 'list',
            items: [
              'Ícono de sobre: llegó por correo. Ícono de celular: llegó por YEP Notifyer.',
              '**Confirmado por 2 fuentes**: dos notificadores avisaron el mismo pago. Cuenta una sola vez.',
              '**Hora**: cuándo llegó el aviso a YEP, no cuándo se hizo el pago.',
              'Si YEP aún no pudo leer el monto, la fila aparece sin ese dato.',
              'La campana marca un pago nuevo que aún no abres.',
              '**Por revisar**: YEP cree que es un pago, pero no supo a qué cuenta entró o no pudo leer bien el aviso. Míralo en tu banco y, si se repite, escríbele al soporte de YEP.',
            ],
          },
        ],
      },
      {
        heading: 'Estado del sistema',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Operación normal**: sin novedades.',
              '**Con pendientes**: hay algo por revisar, como un notificador con retraso o pagos por verificar.',
              '**Atención requerida**: hay algo que necesita acción, como un notificador fuera de línea o avisos que YEP no pudo procesar.',
            ],
          },
          {
            kind: 'tip',
            text: 'Activa la lectura en voz alta con el ícono de parlante de **Eventos de ingreso** y YEP te leerá cada pago que llegue.',
          },
          {
            kind: 'warning',
            text: 'El panel muestra lo que el banco avisó. **Pendientes** incluye pagos por verificar o a los que les faltan datos. Si tienes dudas sobre un pago, compruébalo en tu banco.',
          },
          {
            kind: 'p',
            text: 'Un empleado solo ve las partes y los pagos que el dueño le deja.',
          },
        ],
      },
    ],
    related: ['validar-pago', 'reportes', 'conciliacion'],
  },

  'validar-pago': {
    id: 'validar-pago',
    category: 'dia-a-dia',
    title: 'Saber si un pago llegó y confirmarlo',
    summary:
      'Cómo comprobar un pago con el aviso del banco y, si quieres, confirmarlo o rechazarlo a mano.',
    keywords: [
      'validar pago',
      'verificar',
      'confirmar pago',
      'rechazar',
      'comprobante',
      'pantallazo',
      'me pagaron',
      'entregar',
      'falso',
    ],
    sections: [
      {
        heading: 'Para saber si te pagaron',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Pídele a tu cliente el monto y, si puede, la hora.',
              'Búscalo en **Panel de control** → **Eventos de ingreso**. Puedes escribir el monto en el buscador.',
              'Si aparece, toca la fila y compara monto, hora, quién pagó y la cuenta destino con el pantallazo de tu cliente.',
              'Si no aparece o tienes dudas, míralo en la app de tu banco antes de entregar.',
            ],
          },
          {
            kind: 'warning',
            text: 'Un pantallazo del cliente no prueba que la plata llegó: puede ser falso o de otra cuenta. Lo que cuenta es el aviso de tu banco.',
          },
          {
            kind: 'p',
            text: 'Hoy YEP no lee los pantallazos en la web: compara tú el comprobante con el aviso del banco.',
          },
        ],
      },
      {
        heading: 'Confirmar o rechazar a mano (opcional)',
        blocks: [
          {
            kind: 'p',
            text: 'No tienes que confirmar cada pago: el panel sirve igual solo para enterarte. Confirmar sirve si quieres dejar registro de qué revisaste y quién. Lo hace el dueño.',
          },
          {
            kind: 'steps',
            items: [
              'Toca la fila del pago.',
              'Toca **Verificar** si el botón está disponible.',
              'Elige **Confirmar pago** o **Rechazar**. Queda registrado quién y cuándo.',
            ],
          },
          {
            kind: 'list',
            items: [
              'El dueño ve **Verificar** si el aviso ya está asociado a un pago, YEP aún no lo considera pagado y el estado permite revisarlo.',
              'Confirmar no le pregunta al banco: solo deja registro de que alguien revisó.',
              'Rechazar no devuelve plata y no baja **Total capturado**.',
              'No hay botón para deshacer. Si te equivocas, escríbele al soporte de YEP con el monto y la hora.',
            ],
          },
        ],
      },
    ],
    related: ['panel-de-control', 'conciliacion'],
  },

  conciliacion: {
    id: 'conciliacion',
    category: 'dia-a-dia',
    title: 'Cuadrar pagos y comprobantes',
    summary:
      'Cómo junta YEP los avisos de un mismo pago y cómo comparar con tu banco y con los comprobantes.',
    keywords: [
      'conciliacion',
      'conciliar',
      'cuadrar',
      'cuadre de caja',
      'duplicado',
      'comprobante duplicado',
      'sin comprobante',
      'extracto',
      'pago doble',
      'no cuadra',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'Conciliar es comprobar que cada venta tiene su plata. En YEP lo haces comparando el aviso del banco con lo que te dice el cliente y con tu extracto.',
          },
        ],
      },
      {
        heading: 'Cómo junta YEP los avisos',
        blocks: [
          {
            kind: 'list',
            items: [
              'Si YEP reconoce avisos del mismo pago, los reúne en una fila y suma el monto una sola vez. Si llegaron de dos notificadores, verás **Confirmado por 2 fuentes**.',
              'Además del monto, la cuenta y la hora, YEP tiene en cuenta datos como la referencia y el remitente cuando están disponibles.',
              'Si dos avisos quedan en filas distintas, compáralos con tu banco para saber si corresponden al mismo pago.',
            ],
          },
        ],
      },
      {
        heading: 'El ícono de comprobante',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Sin comprobante todavía**: llegó el aviso del banco y el pago no tiene un comprobante registrado. Es lo normal.',
              '**Tiene comprobante**: el pago tiene un comprobante registrado. Lo ves en el detalle, en **Soportes relacionados**.',
              '**Comprobante duplicado**: ese comprobante ya se usó en otro pago. Revisa en tu banco antes de entregar y, si tienes dudas, escríbele al soporte de YEP.',
            ],
          },
          {
            kind: 'p',
            text: 'La sección **Conciliación** que menciona ese ícono no está disponible para los negocios por ahora.',
          },
        ],
      },
      {
        heading: 'Cuadrar con tu banco',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Informes**, elige el rango y **Todas las sedes**.',
              'Descarga el PDF o el CSV.',
              'Compara las filas con tu extracto, por monto y hora.',
            ],
          },
          {
            kind: 'p',
            text: 'Si algo no cuadra, recuerda que **Total capturado** también puede sumar montos de avisos por revisar o de pagos rechazados. Compara las filas con tu extracto para identificar avisos que falten o que representen el mismo pago.',
          },
          {
            kind: 'warning',
            text: 'Si un pago está en YEP y no en tu banco, no lo des por pagado y escríbele al soporte de YEP.',
          },
        ],
      },
    ],
    related: ['validar-pago', 'reportes', 'panel-de-control'],
  },

  reportes: {
    id: 'reportes',
    category: 'dia-a-dia',
    title: 'Informes en PDF o CSV',
    summary: 'Descarga los pagos de un rango de fechas para tu contabilidad o para cuadrar caja.',
    keywords: [
      'informe',
      'informes',
      'reporte',
      'pdf',
      'csv',
      'excel',
      'descargar',
      'contabilidad',
      'cierre de caja',
    ],
    sections: [
      {
        heading: 'Descargar un informe',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a Negocio → **Informes**.',
              'Elige el **Rango**. Por defecto es **Hoy**.',
              'Elige una **Sede** para ver sus movimientos. Para incluir también los avisos sin sede, deja **Todas las sedes**.',
              'Toca **Generar PDF** o **Generar CSV**. Se descarga solo.',
            ],
          },
        ],
      },
      {
        heading: 'Qué trae',
        blocks: [
          {
            kind: 'list',
            items: [
              'El PDF trae un resumen (monto total, transacciones recibidas, pagadas, pendientes, en revisión y rechazadas) y la lista de movimientos.',
              'El CSV trae los movimientos para abrirlos en Excel u otra hoja de cálculo.',
              'Si aplica, trae aparte los pagos de días anteriores que llegaron en este período.',
            ],
          },
        ],
      },
      {
        heading: 'Bueno saber',
        blocks: [
          {
            kind: 'list',
            items: [
              'El informe usa la hora de transferencia cuando viene en el aviso. Si falta, usa la hora en que llegó a YEP.',
              '**Pagadas** son las transacciones que YEP puede considerar pagadas, por ejemplo, las confirmadas por el dueño o verificadas por el banco.',
              'La columna **Estado** muestra el estado del aviso. Si no hay avisos para el rango y la sede, los movimientos muestran las transacciones registradas y su estado.',
              'El informe se calcula cada vez que lo generas: un aviso que llega tarde puede cambiar un día pasado.',
              'El dueño puede habilitar **Informes** para un empleado. El archivo incluye los movimientos del rango y la sede que elija, sin aplicar **Cuentas y llaves visibles**.',
              'Con el negocio bloqueado por falta de pago, **Informes** no está disponible.',
            ],
          },
        ],
      },
    ],
    related: ['panel-de-control', 'conciliacion'],
  },

  // ─── Cuenta ─────────────────────────────────────────────────────────────────
  suscripcion: {
    id: 'suscripcion',
    category: 'cuenta',
    title: 'Planes y precios',
    summary:
      'Cuánto cuesta cada plan, qué trae, cómo elegirlo y qué pasa si el pago no llega a tiempo.',
    keywords: [
      'plan',
      'planes',
      'suscripcion',
      'precio',
      'precios',
      'cuanto cuesta',
      'valor',
      'basic',
      'medium',
      'pro',
      'anual',
      'mensual',
      'bloqueado',
      'adicionales',
      'subir de plan',
    ],
    sections: [
      {
        heading: 'Precios',
        blocks: [
          {
            kind: 'p',
            text: 'Precios mensuales en pesos colombianos. En todos los planes ver los pagos en el panel no tiene límite.',
          },
          {
            kind: 'list',
            items: [
              '**Basic — $ 30.000 al mes.** 1 sede, 2 usuarios, 2 cuentas bancarias, 900 avisos de WhatsApp al mes e historial de 30 días.',
              '**Medium — $ 50.000 al mes.** 2 sedes, 4 usuarios, 3 cuentas bancarias, 2.000 avisos de WhatsApp al mes e historial de 90 días.',
              '**Pro — $ 90.000 al mes.** 5 sedes, 8 usuarios, 4 cuentas bancarias, 4.000 avisos de WhatsApp al mes, historial de 180 días y soporte prioritario.',
              '**Pro+ — a la medida.** Para varios negocios, más de 5.000 avisos de WhatsApp o integraciones. Escríbenos para cotizarlo.',
            ],
          },
          {
            kind: 'tip',
            text: 'También puedes pagar el año: el precio de cada ciclo aparece al elegir el plan en **Planes disponibles**.',
          },
        ],
      },
      {
        heading: 'Elegir un plan',
        blocks: [
          {
            kind: 'steps',
            items: [
              'Ve a **Más opciones** → **Suscripción** → **Planes disponibles**.',
              'Para **Basic**, **Medium** o **Pro**, toca **Solicitar cambio** o **Elegir este plan**. Para **Pro+**, toca **Contáctanos** para cotizarlo.',
              'Elige el ciclo, **Mensual** o **Anual**, y toca **Enviar solicitud**. La pantalla muestra el precio del ciclo que elijas.',
              'Si la solicitud genera una cuenta de cobro, págala y repórtala en **Cuentas de cobro**.',
            ],
          },
          {
            kind: 'p',
            text: 'Al contratar o reactivar, se genera el cobro del ciclo y el plan se activa al confirmar tu pago. Si ya tienes un plan, bajar de precio se agenda para el siguiente ciclo. Al subir de plan, puede generarse un cobro por los días que quedan del ciclo actual.',
          },
        ],
      },
      {
        heading: '¿Qué plan me sirve?',
        blocks: [
          {
            kind: 'p',
            text: 'Empieza por cuántas sedes y personas usan YEP, y cuántos avisos de WhatsApp necesitas al mes. Si dudas, empieza con uno y súbelo cuando lo necesites.',
          },
          {
            kind: 'p',
            text: 'Cada intento de aviso de WhatsApp usa un cupo por número. Con 30 pagos al día y un intento para cada uno de 2 números, son unos 1.800 al mes. Si se agota la cuota, YEP usa tus recargas.',
          },
          {
            kind: 'tip',
            text: 'Si solo te falta un poco, en **Solicitudes de cambio de plan** puedes pedir sedes o usuarios adicionales, o comprar avisos de WhatsApp.',
          },
        ],
      },
      {
        heading: 'Si el pago no llega a tiempo',
        blocks: [
          {
            kind: 'warning',
            text: 'Si llega tu fecha de corte, o termina la prueba, sin un pago confirmado ni reportado, tu negocio se bloquea: no ves los pagos y no salen WhatsApp. YEP sigue guardando los pagos y los ves cuando se confirme tu pago, pero los WhatsApp de esos días no se recuperan.',
          },
          {
            kind: 'p',
            text: 'Solo el dueño ve **Suscripción**.',
          },
        ],
      },
    ],
    related: ['cuentas-de-cobro', 'avisos-whatsapp'],
  },

  'cuentas-de-cobro': {
    id: 'cuentas-de-cobro',
    category: 'cuenta',
    title: 'Cuentas de cobro',
    summary: 'Cómo te cobra YEP, dónde ver tus cuentas de cobro y cómo reportar tu pago.',
    keywords: [
      'cuenta de cobro',
      'cuentas de cobro',
      'pagar yep',
      'reportar pago',
      'fecha de corte',
      'nit',
      'a nombre de',
      'pago reportado',
      'bloqueo',
      'cobro',
    ],
    sections: [
      {
        blocks: [
          {
            kind: 'p',
            text: 'YEP se paga por adelantado: pagas el periodo antes de usarlo. La cuenta de cobro es el documento con el que te cobramos. Solo la ve el dueño, en **Más opciones** → **Cuentas de cobro**.',
          },
        ],
      },
      {
        heading: 'Cuándo se emite',
        blocks: [
          {
            kind: 'list',
            items: [
              'La primera, al elegir tu plan.',
              'Las siguientes se emiten **5 días antes** de tu fecha de corte. Consúltalas en **Cuentas de cobro**. YEP puede avisarte por WhatsApp o correo.',
            ],
          },
        ],
      },
      {
        heading: 'Pagar y reportar',
        blocks: [
          {
            kind: 'steps',
            items: [
              `Pídele los datos para pagar al soporte de YEP por WhatsApp, ${SUPPORT_WHATSAPP}. Dentro de YEP no hay pago en línea.`,
              'Paga antes de tu fecha de corte.',
              'En **Cuentas de cobro**, en la fila **Emitida**, toca **Reportar pago**.',
              'Adjunta el comprobante (JPG, PNG o PDF de hasta 10 MB), agrega una referencia si quieres y toca **Enviar a revisión**.',
            ],
          },
          {
            kind: 'p',
            text: 'Si reportas antes del corte, tu servicio sigue activo mientras el equipo revisa. Si el negocio ya estaba bloqueado, reportar no lo desbloquea: se desbloquea cuando el equipo confirma el pago.',
          },
        ],
      },
      {
        heading: 'Estados',
        blocks: [
          {
            kind: 'list',
            items: [
              '**Emitida**: falta pagar y reportar.',
              '**Pago reportado (en revisión)**: el equipo de YEP la está revisando.',
              '**Pagada**: confirmada. No hay nada que hacer.',
              '**Cancelada**: anulada, ya no se debe. Mira si hay otra **Emitida**.',
            ],
          },
        ],
      },
      {
        heading: 'A nombre de quién sale',
        blocks: [
          {
            kind: 'p',
            text: 'Sale a nombre de un dueño o del negocio con su NIT. Se cambia en Negocio → **Datos del negocio** → **Editar** → **Cuentas de cobro a nombre de**. El cambio aplica a las cuentas de cobro nuevas.',
          },
          {
            kind: 'warning',
            text: 'Los avisos de cobro de YEP nunca traen una cuenta bancaria ni una llave para pagar. Si te llega un mensaje así, no pagues y confírmalo con el soporte de YEP.',
          },
        ],
      },
    ],
    related: ['suscripcion'],
  },
};
