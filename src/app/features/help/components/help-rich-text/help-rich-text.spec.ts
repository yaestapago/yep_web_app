import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HelpRichText } from './help-rich-text';

describe('HelpRichText', () => {
  function render(text: string): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HelpRichText);
    fixture.componentRef.setInput('text', text);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('conserva la negrita, la puntuación y los enlaces internos de las guías', () => {
    const view = render('Elige **Reenviar a**. Mira [Gmail](/help/correo-gmail) u [Outlook](/help/correo-outlook).');
    const links = Array.from(view.querySelectorAll('a'), (link) => link.getAttribute('href'));

    expect(view.querySelector('strong')?.textContent).toBe('Reenviar a');
    expect(links).toEqual(['/help/correo-gmail', '/help/correo-outlook']);
    expect(view.textContent).toBe('Elige Reenviar a. Mira Gmail u Outlook.');
  });

  it('dibuja el HTML y los destinos externos o fuera de /help como texto', () => {
    const text = '[Web](https://ejemplo.test) [Cuenta](/businesses/abc) [Salida](/help/../login) <button>Abrir</button>';
    const view = render(text);

    expect(view.querySelector('a, button')).toBeNull();
    expect(view.textContent).toBe(text);
  });
});
