import { helpPlainText, helpTextParts, normalizeHelpText } from './help-text';

describe('help-text', () => {
  it('parte **negrita** en trozos sin interpretar HTML', () => {
    expect(helpTextParts('Abre **Ajustes** y toca <b>OK</b>')).toEqual([
      { text: 'Abre ', strong: false },
      { text: 'Ajustes', strong: true },
      { text: ' y toca <b>OK</b>', strong: false },
    ]);
    expect(helpTextParts('Sin negrita')).toEqual([{ text: 'Sin negrita', strong: false }]);
    expect(helpTextParts('**Todo**')).toEqual([{ text: 'Todo', strong: true }]);
  });

  it('quita los ** para texto plano', () => {
    expect(helpPlainText('Tu **llave** Bre-B')).toBe('Tu llave Bre-B');
  });

  it('normaliza tildes, mayúsculas y espacios', () => {
    expect(normalizeHelpText('  Configuración   del CELULAR ñandú ')).toBe(
      'configuracion del celular nandu',
    );
  });
});
