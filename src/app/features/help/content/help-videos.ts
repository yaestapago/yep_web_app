/**
 * Videos de ayuda servidos desde `public/assets/help/`. Cada uno trae su póster y
 * subtítulos en español (apagados por defecto: la persona los prende con CC).
 * `waitForMedia` deja oculto el acceso al video hasta que el archivo carga.
 */
export interface HelpVideoAsset {
  readonly kind: 'video';
  readonly src: string;
  readonly captions: string;
  readonly poster: string;
  readonly title: string;
  readonly duration: string;
  readonly waitForMedia: boolean;
}

function helpVideo(name: string, title: string, duration: string): HelpVideoAsset {
  return {
    kind: 'video',
    src: `/assets/help/${name}.mp4`,
    captions: `/assets/help/${name}.es.vtt`,
    poster: `/assets/help/${name}-poster.jpg`,
    title,
    duration,
    waitForMedia: true,
  };
}

export const EXPLAINER_VIDEO = helpVideo('yep-explicativo', 'Así funciona YEP', '0:52');

export const EMAIL_NOTIFIER_VIDEO = helpVideo(
  'yep-notificador-correo',
  'Cómo se configura el notificador de correo',
  '1:27',
);

export const EMPLOYEES_VIDEO = helpVideo('yep-equipo', 'Cómo sumar a tu equipo', '0:44');

export const WHATSAPP_ALERTS_VIDEO = helpVideo(
  'yep-whatsapp',
  'Cómo activar las alertas por WhatsApp',
  '0:44',
);

export const ANDROID_NOTIFIER_VIDEO = helpVideo(
  'yep-notificador-celular',
  'Cómo conectar un celular Android con YEP Notifyer',
  '1:02',
);

/**
 * Tutoriales grabados en Loom, más largos y en pantalla real, para configurar el reenvío del
 * correo. Son los mismos que comparte Zaira (`backend/src/assistant/knowledge/correo.ts`):
 * si se regraban, se cambian en los dos lados.
 */
export const EMAIL_LOOM_TUTORIALS = [
  { label: 'Paso a paso con Gmail', url: 'https://www.loom.com/share/c0b23012d8ba4f23908c0d678a10ea1c' },
  { label: 'Paso a paso con Outlook', url: 'https://www.loom.com/share/6af518806353438ea342fced7f7eca40' },
] as const;
