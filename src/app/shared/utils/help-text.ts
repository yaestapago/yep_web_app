/**
 * Texto de ayuda partido en trozos para pintar énfasis y enlaces desde la plantilla.
 */
export interface HelpTextPart {
  text: string;
  strong: boolean;
  link?: string;
}

const MARKUP = /\*\*(.+?)\*\*|\[([^\]\r\n]+)\]\((\/help\/[a-z0-9]+(?:-[a-z0-9]+)*)\)/g;

export function helpTextParts(text: string): HelpTextPart[] {
  const parts: HelpTextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(MARKUP)) {
    const start = match.index ?? 0;
    if (start > last) {
      parts.push({ text: text.slice(last, start), strong: false });
    }
    if (match[3]) {
      parts.push({ text: match[2], strong: false, link: match[3] });
    } else {
      parts.push({ text: match[1], strong: true });
    }
    last = start + match[0].length;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), strong: false });
  }
  return parts;
}

/** Quita el marcado para buscar o para usar el texto en atributos. */
export function helpPlainText(text: string): string {
  return helpTextParts(text).map((part) => part.text).join('');
}

/** Minúsculas y sin tildes ni diéresis: "Bre-B Llave" → "bre-b llave", "Teléfono" → "telefono". */
export function normalizeHelpText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
