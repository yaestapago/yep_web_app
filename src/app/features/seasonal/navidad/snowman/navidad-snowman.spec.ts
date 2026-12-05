import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NavidadDirector } from '../navidad-director';
import { NAVIDAD_RANDOM, SNOWMAN_PHRASES } from '../navidad.config';
import { NavidadSnowman } from './navidad-snowman';

/** Azar controlado: devuelve los valores en orden y luego 0,5. */
function sequence(...values: number[]): () => number {
  return () => (values.length ? (values.shift() as number) : 0.5);
}

describe('NavidadSnowman', () => {
  let fixture: ComponentFixture<NavidadSnowman>;

  function create(random: () => number, demo = false): NavidadSnowman {
    TestBed.configureTestingModule({
      imports: [NavidadSnowman],
      providers: [{ provide: NAVIDAD_RANDOM, useValue: random }],
    });
    fixture = TestBed.createComponent(NavidadSnowman);
    fixture.componentRef.setInput('demo', demo);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  function advance(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  const walker = () => (fixture.nativeElement as HTMLElement).querySelector('.walker');

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('aparece por primera vez a los 15–25 s, cruza y vuelve a los 2–4 min', () => {
    // primera aparición (0 → 15 s), cruce (0 → 12 s), sin saludo, izquierda→derecha, intervalo (1 → 4 min)
    const snowman = create(sequence(0, 0, 0.9, 0.2, 1));
    expect(snowman.phase()).toBe('idle');
    expect(walker()).toBeNull();

    advance(14_999);
    expect(snowman.phase()).toBe('idle');
    advance(1);
    expect(snowman.phase()).toBe('walking');
    expect(snowman.direction()).toBe('ltr');
    expect(walker()?.getAttribute('style')).toContain('--navidad-walk-ms: 12000ms');

    advance(11_999);
    expect(snowman.phase()).toBe('walking');
    advance(1);
    expect(snowman.phase()).toBe('idle');
    expect(walker()).toBeNull();

    advance(239_999);
    expect(snowman.phase()).toBe('idle');
    advance(1);
    expect(snowman.phase()).toBe('walking');
  });

  it('a veces se detiene a la mitad, saluda con una frase de la config y sigue', () => {
    // primera (15 s), cruce (12 s), saluda (0 < 1/3), derecha→izquierda, frase (0 → la primera)
    const snowman = create(sequence(0, 0, 0, 0.9, 0));
    advance(15_000);
    expect(snowman.direction()).toBe('rtl');
    advance(5_999);
    expect(snowman.phase()).toBe('walking');
    advance(1);
    expect(snowman.phase()).toBe('waving');
    expect(walker()?.classList).toContain('walker--waving');
    expect(walker()?.querySelector('.bubble')?.textContent?.trim()).toBe(SNOWMAN_PHRASES[0]);
    advance(3_200);
    expect(snowman.phase()).toBe('walking');
    expect(snowman.bubble()).toBe(false);
    // 12 s de cruce + 3,2 s de saludo
    advance(6_000);
    expect(snowman.phase()).toBe('idle');
  });

  it('al tocarlo dice una frase de la config 3 s, sin repetir la anterior', () => {
    // primera, cruce, sin saludo, dirección; luego dos frases que caen en la misma (0,3)
    const snowman = create(sequence(0, 0, 0.9, 0.2, 0.3, 0.3));
    advance(15_000);
    snowman.greet();
    fixture.detectChanges();
    const first = snowman.phrase();
    expect(SNOWMAN_PHRASES).toContain(first);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(first);
    advance(3_000);
    expect(snowman.bubble()).toBe(false);
    snowman.greet();
    expect(SNOWMAN_PHRASES).toContain(snowman.phrase());
    expect(snowman.phrase()).not.toBe(first);
  });

  it('si Santa está en escena, espera su turno', () => {
    const snowman = create(sequence(0, 0, 0.9, 0.2));
    const director = TestBed.inject(NavidadDirector);
    director.claim('santa');
    advance(15_000);
    expect(snowman.phase()).toBe('idle');
    advance(5_000);
    expect(snowman.phase()).toBe('idle');
    director.release('santa');
    advance(5_000);
    expect(snowman.phase()).toBe('walking');
    expect(director.onStage).toBe('snowman');
    advance(12_000);
    expect(director.onStage).toBeNull();
  });

  it('con la pestaña oculta se salta el turno', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const snowman = create(sequence(0, 0));
    advance(15_000);
    expect(snowman.phase()).toBe('idle');
    hidden.mockRestore();
  });

  it('en modo demo aparece al segundo', () => {
    const snowman = create(sequence(0.5), true);
    advance(1_000);
    expect(snowman.phase()).toBe('walking');
  });

  it('limpia sus temporizadores al destruirse', () => {
    create(sequence(0, 0, 0));
    advance(15_000);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });
});
