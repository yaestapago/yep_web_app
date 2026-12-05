import { HELP_ARTICLES } from './help-articles';
import type { HelpArticleId } from './help.models';
import {
  ANDROID_NOTIFIER_VIDEO,
  EMAIL_NOTIFIER_VIDEO,
  EMPLOYEES_VIDEO,
  EXPLAINER_VIDEO,
  WHATSAPP_ALERTS_VIDEO,
} from './help-videos';

describe('Videos de ayuda', () => {
  it.each([
    [EXPLAINER_VIDEO, 'yep-explicativo', '0:52'],
    [EMAIL_NOTIFIER_VIDEO, 'yep-notificador-correo', '1:27'],
    [EMPLOYEES_VIDEO, 'yep-equipo', '0:44'],
    [WHATSAPP_ALERTS_VIDEO, 'yep-whatsapp', '0:44'],
    [ANDROID_NOTIFIER_VIDEO, 'yep-notificador-celular', '1:02'],
  ])('registra %#: video, subtítulos, póster y duración', (video, name, duration) => {
    expect(video).toMatchObject({
      kind: 'video',
      src: `/assets/help/${name}.mp4`,
      captions: `/assets/help/${name}.es.vtt`,
      poster: `/assets/help/${name}-poster.jpg`,
      duration,
      waitForMedia: true,
    });
    expect(video.title).toBeTruthy();
  });

  it.each<[HelpArticleId, typeof EXPLAINER_VIDEO]>([
    ['que-es-yep', EXPLAINER_VIDEO],
    ['primeros-pasos', EXPLAINER_VIDEO],
    ['notificador-correo', EMAIL_NOTIFIER_VIDEO],
    ['notificador-celular', ANDROID_NOTIFIER_VIDEO],
    ['empleados-y-roles', EMPLOYEES_VIDEO],
    ['avisos-whatsapp', WHATSAPP_ALERTS_VIDEO],
  ])('la guía %s abre con su video', (id, video) => {
    expect(HELP_ARTICLES[id].sections[0].blocks[0]).toBe(video);
  });

  it('la guía del notificador de celular ofrece pedirlo por WhatsApp', () => {
    const blocks = HELP_ARTICLES['notificador-celular'].sections.flatMap((s) => s.blocks);
    expect(blocks).toContainEqual({ kind: 'android-request' });
  });
});
