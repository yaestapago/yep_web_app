import { NAVIDAD_CONFIG, isNavidadActive, isSnowRoute } from './navidad.config';

describe('navidad.config', () => {
  describe('isNavidadActive', () => {
    it('apaga antes del inicio', () => {
      expect(isNavidadActive(new Date(2026, 10, 30, 23, 59, 59))).toBe(false);
    });

    it('enciende desde el primer día y durante la temporada', () => {
      expect(isNavidadActive(new Date(2026, 11, 1, 0, 0, 0))).toBe(true);
      expect(isNavidadActive(new Date(2026, 11, 24, 20, 0, 0))).toBe(true);
      expect(isNavidadActive(new Date(2027, 0, 6, 23, 59, 59))).toBe(true);
    });

    it('se apaga sola el 7 de enero de 2027', () => {
      expect(isNavidadActive(new Date(2027, 0, 7, 0, 0, 0))).toBe(false);
      expect(isNavidadActive(new Date(2027, 5, 1))).toBe(false);
    });

    it('respeta enabled: false aunque esté en fecha', () => {
      expect(
        isNavidadActive(new Date(2026, 11, 24), { ...NAVIDAD_CONFIG, enabled: false }),
      ).toBe(false);
    });
  });

  describe('isSnowRoute', () => {
    const entryOnly = { ...NAVIDAD_CONFIG, snowEverywhere: false };

    it('con snowEverywhere hay nieve en todas las pantallas', () => {
      const everywhere = { ...NAVIDAD_CONFIG, snowEverywhere: true };
      expect(isSnowRoute('/businesses/abc/dashboard', everywhere)).toBe(true);
      expect(isSnowRoute('/settings', everywhere)).toBe(true);
    });

    it('solo en entrada: reconoce las pantallas de entrada, con o sin query', () => {
      expect(isSnowRoute('/login', entryOnly)).toBe(true);
      expect(isSnowRoute('/login?returnUrl=%2Fbusinesses', entryOnly)).toBe(true);
      expect(isSnowRoute('/register', entryOnly)).toBe(true);
      expect(isSnowRoute('/forgot-password', entryOnly)).toBe(true);
      expect(isSnowRoute('/reset-password?token=abc', entryOnly)).toBe(true);
      expect(isSnowRoute('/onboarding', entryOnly)).toBe(true);
    });

    it('solo en entrada: no pone nieve en las pantallas de trabajo', () => {
      expect(isSnowRoute('/', entryOnly)).toBe(false);
      expect(isSnowRoute('/businesses', entryOnly)).toBe(false);
      expect(isSnowRoute('/businesses/abc/dashboard', entryOnly)).toBe(false);
      expect(isSnowRoute('/settings', entryOnly)).toBe(false);
      expect(isSnowRoute('/login-history', entryOnly)).toBe(false);
    });
  });
});
