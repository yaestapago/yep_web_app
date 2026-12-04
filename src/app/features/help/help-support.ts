import { SUPPORT_WHATSAPP_URL } from '../../shared/constants/legal.constants';

/**
 * WhatsApp de soporte con un mensaje ya escrito. Es el último recurso del Centro de ayuda:
 * si nombra la guía, soporte sabe qué leyó el cliente antes de escribir.
 */
export function helpSupportWhatsappUrl(articleTitle?: string | null): string {
  const message = articleTitle
    ? `Hola, YEP. Leí la guía "${articleTitle}" del Centro de ayuda y todavía necesito ayuda.`
    : 'Hola, YEP. Busqué en el Centro de ayuda y todavía necesito ayuda.';
  return `${SUPPORT_WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}
