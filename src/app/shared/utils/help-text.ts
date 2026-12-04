/**
 * Texto de ayuda con `**negrita**` partido en trozos para pintarlo con `<strong>` desde la
 * plantilla, sin `innerHTML`: el catálogo es estático, pero así nunca se interpreta HTML.
 */
export interface HelpTextPart {
  text: string;
  strong: boolean;
}

const BOLD = /\*\*(.+?)\*\*/g;

export function helpTextParts(text: string): HelpTextPart[] {
  const parts: HelpTextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(BOLD)) {
    const start = match.index ?? 0;
    if (start > last) {
      parts.push({ text: text.slice(last, start), strong: false });
    }
    parts.push({ text: match[1], strong: true });
    last = start + match[0].length;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), strong: false });
  }
  return parts;
}

/** Quita los `**` para buscar o para usar el texto en atributos. */
export function helpPlainText(text: string): string {
  return text.replace(BOLD, '$1');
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
