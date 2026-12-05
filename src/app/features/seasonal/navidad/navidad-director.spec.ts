import { NavidadDirector } from './navidad-director';

describe('NavidadDirector', () => {
  it('solo deja a uno en escena a la vez', () => {
    const director = new NavidadDirector();
    expect(director.claim('snowman')).toBe(true);
    expect(director.claim('santa')).toBe(false);
    expect(director.onStage).toBe('snowman');
    director.release('snowman');
    expect(director.claim('santa')).toBe(true);
    expect(director.onStage).toBe('santa');
  });

  it('se turnan: quien acaba de salir cede si el otro está esperando', () => {
    const director = new NavidadDirector();
    director.claim('santa');
    expect(director.claim('snowman')).toBe(false);
    director.release('santa');
    expect(director.claim('santa')).toBe(false);
    expect(director.claim('snowman')).toBe(true);
  });

  it('si nadie espera, el mismo puede volver a salir', () => {
    const director = new NavidadDirector();
    director.claim('santa');
    director.release('santa');
    expect(director.claim('santa')).toBe(true);
  });

  it('soltar sin estar en escena solo lo saca de la espera', () => {
    const director = new NavidadDirector();
    director.claim('santa');
    director.claim('snowman');
    director.release('snowman');
    expect(director.onStage).toBe('santa');
    director.release('santa');
    expect(director.claim('santa')).toBe(true);
  });
});
