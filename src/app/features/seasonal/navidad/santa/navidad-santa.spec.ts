import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NavidadDirector } from '../navidad-director';
import { NAVIDAD_RANDOM, SANTA_PHRASES, pickPhrase } from '../navidad.config';
import { NavidadSanta } from './navidad-santa';

/** Azar controlado: devuelve los valores en orden y luego 0,5. */
function sequence(...values: number[]): () => number {
  return () => (values.length ? (values.shift() as number) : 0.5);
}

describe('NavidadSanta', () => {
  let fixture: ComponentFixture<NavidadSanta>;

  function create(random: () => number, demo = false): NavidadSanta {
    TestBed.configureTestingModule({
      imports: [NavidadSanta],
      providers: [{ provide: NAVIDAD_RANDOM, useValue: random }],
    });
    fixture = TestBed.createComponent(NavidadSanta);
    fixture.componentRef.setInput('demo', demo);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  function advance(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  const flyer = () => (fixture.nativeElement as HTMLElement).querySelector('.flyer');
  const bubble = () => (fixture.nativeElement as HTMLElement).querySelector('.bubble');

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('sale por primera vez a los 45–90 s, cruza y vuelve a los 4–7 min', () => {
    // primera (0 → 45 s), cruce (0 → 10 s), izquierda→derecha, frase, intervalo (1 → 7 min)
    const santa = create(sequence(0, 0, 0.2, 0, 1));
    expect(flyer()).toBeNull();

    advance(44_999);
    expect(santa.phase()).toBe('idle');
    advance(1);
    expect(santa.phase()).toBe('flying');
    expect(santa.direction()).toBe('ltr');
    expect(flyer()?.getAttribute('style')).toContain('--navidad-fly-ms: 10000ms');

    advance(9_999);
    expect(santa.phase()).toBe('flying');
    advance(1);
    expect(santa.phase()).toBe('idle');
    expect(flyer()).toBeNull();

    advance(419_999);
    expect(santa.phase()).toBe('idle');
    advance(1);
    expect(santa.phase()).toBe('flying');
  });

  it('a mitad de camino dice una frase de la config durante 3,5 s', () => {
    // primera (45 s), cruce (1 → 14 s), derecha→izquierda, frase (0 → la primera)
    const santa = create(sequence(0, 1, 0.9, 0));
    advance(45_000);
    expect(santa.direction()).toBe('rtl');
    expect(flyer()?.classList).toContain('flyer--rtl');
    // globo centrado en la mitad: 7 s − 1,75 s
    advance(5_249);
    expect(bubble()).toBeNull();
    advance(1);
    expect(bubble()?.textContent?.trim()).toBe(SANTA_PHRASES[0]);
    advance(3_500);
    expect(bubble()).toBeNull();
    expect(santa.phase()).toBe('flying');
  });

  it('no repite la frase anterior', () => {
    expect(pickPhrase(SANTA_PHRASES, SANTA_PHRASES[2], () => 0.5)).toBe(SANTA_PHRASES[3]);
    expect(pickPhrase(SANTA_PHRASES, SANTA_PHRASES[2], () => 0.99)).toBe(SANTA_PHRASES[4]);
    expect(pickPhrase(['única'], 'única', () => 0)).toBe('única');
    // dos vuelos seguidos con el mismo azar dan frases distintas
    const santa = create(sequence(0, 0, 0.2, 0.3, 0, 0, 0.2, 0.3), true);
    advance(1_000);
    const first = santa.phrase();
    advance(10_000 + 3_000);
    expect(santa.phase()).toBe('flying');
    expect(SANTA_PHRASES).toContain(santa.phrase());
    expect(santa.phrase()).not.toBe(first);
  });

  it('nunca sale mientras el muñeco camina: espera y reintenta', () => {
    const santa = create(sequence(0, 0, 0.2, 0));
    const director = TestBed.inject(NavidadDirector);
    expect(director.claim('snowman')).toBe(true);

    advance(45_000);
    expect(santa.phase()).toBe('idle');
    advance(5_000);
    expect(santa.phase()).toBe('idle');

    director.release('snowman');
    advance(5_000);
    expect(santa.phase()).toBe('flying');
    expect(director.onStage).toBe('santa');
    // mientras vuela, el muñeco no puede salir
    expect(director.claim('snowman')).toBe(false);
    advance(10_000);
    expect(director.onStage).toBeNull();
    expect(director.claim('snowman')).toBe(true);
  });

  it('con la pestaña oculta se salta el turno', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const santa = create(sequence(0, 0));
    advance(45_000);
    expect(santa.phase()).toBe('idle');
    hidden.mockRestore();
  });

  it('en modo demo sale al segundo', () => {
    const santa = create(sequence(0.5), true);
    advance(1_000);
    expect(santa.phase()).toBe('flying');
  });

  it('limpia sus temporizadores y suelta el escenario al destruirse', () => {
    create(sequence(0, 0, 0));
    advance(45_000);
    const director = TestBed.inject(NavidadDirector);
    expect(director.onStage).toBe('santa');
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
    expect(director.onStage).toBeNull();
  });
});
