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
    it('reconoce las pantallas de entrada, con o sin query', () => {
      expect(isSnowRoute('/login')).toBe(true);
      expect(isSnowRoute('/login?returnUrl=%2Fbusinesses')).toBe(true);
      expect(isSnowRoute('/register')).toBe(true);
      expect(isSnowRoute('/forgot-password')).toBe(true);
      expect(isSnowRoute('/reset-password?token=abc')).toBe(true);
      expect(isSnowRoute('/onboarding')).toBe(true);
    });

    it('no pone nieve en las pantallas de trabajo', () => {
      expect(isSnowRoute('/')).toBe(false);
      expect(isSnowRoute('/businesses')).toBe(false);
      expect(isSnowRoute('/businesses/abc/dashboard')).toBe(false);
      expect(isSnowRoute('/settings')).toBe(false);
      expect(isSnowRoute('/login-history')).toBe(false);
    });
  });
});
