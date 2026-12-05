import { InjectionToken } from '@angular/core';

/**
 * Navidad en YEP: configuración única (ver README.md de esta carpeta).
 *
 * Fechas en hora local, `end` exclusivo: el 7 de enero de 2027 ya no se monta nada.
 * Para apagarlo antes, `enabled: false`. Para quitarlo del todo, borra esta carpeta y el
 * montaje en `app.html`/`app.ts` (pasos en el README).
 */
export interface NavidadConfig {
  enabled: boolean;
  /** Primer día visible (`YYYY-MM-DD`, inclusive). */
  start: string;
  /** Día en que se apaga solo (`YYYY-MM-DD`, exclusivo). */
  end: string;
  /**
   * `true`: nieve y guirnalda en TODA la app (decisión del dueño, dic. 2026).
   * `false`: solo en las pantallas de entrada de `NAVIDAD_SNOW_ROUTES`.
   */
  snowEverywhere: boolean;
}

export const NAVIDAD_CONFIG: NavidadConfig = {
  enabled: true,
  start: '2026-12-01',
  end: '2027-01-07',
  snowEverywhere: true,
};

/**
 * Pantallas de entrada: con `snowEverywhere: false`, las únicas con nieve y guirnalda.
 * El muñeco pasa por toda la app en cualquier caso.
 */
export const NAVIDAD_SNOW_ROUTES: readonly string[] = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
];

/**
 * Colores de temporada que no existen como token de la app. Viven aquí (y no en `styles.scss`)
 * para que borrar la carpeta borre todo. El componente raíz los publica como `--navidad-*`.
 * Tinta, verde y lima salen de los tokens de marca (`--brand-*`).
 */
export const NAVIDAD_PALETTE = {
  red: '#E5484D',
  carrot: '#F5A524',
  snow: '#FFFFFF',
  paper: '#F4F8F7',
  /** Copos del canvas: relleno papel con un borde tinta al 22 % (se ven sobre claro y sobre tinta). */
  flakeFill: 'rgba(244, 248, 247, 0.95)',
  flakeEdge: 'rgba(1, 46, 49, 0.22)',
} as const;

/** Tiempos del muñeco de nieve (ms). */
export interface SnowmanTiming {
  firstMinMs: number;
  firstMaxMs: number;
  intervalMinMs: number;
  intervalMaxMs: number;
  walkMinMs: number;
  walkMaxMs: number;
  waveMs: number;
  /** Probabilidad de detenerse a saludar a mitad de camino. */
  waveChance: number;
  bubbleMs: number;
}

export const SNOWMAN_TIMING: SnowmanTiming = {
  firstMinMs: 15_000,
  firstMaxMs: 25_000,
  intervalMinMs: 120_000,
  intervalMaxMs: 240_000,
  walkMinMs: 12_000,
  walkMaxMs: 18_000,
  waveMs: 2_400,
  waveChance: 1 / 3,
  bubbleMs: 2_000,
};

/** `?navidad=demo`: aparece al segundo, vuelve a los 4 s y siempre saluda (para revisarlo). */
export const SNOWMAN_DEMO_TIMING: SnowmanTiming = {
  ...SNOWMAN_TIMING,
  firstMinMs: 1_000,
  firstMaxMs: 1_000,
  intervalMinMs: 4_000,
  intervalMaxMs: 4_000,
  waveChance: 1,
};

/** Inyectables para pruebas: configuración, reloj y azar. */
export const NAVIDAD_CONFIG_TOKEN = new InjectionToken<NavidadConfig>('NAVIDAD_CONFIG', {
  providedIn: 'root',
  factory: () => NAVIDAD_CONFIG,
});
export const NAVIDAD_NOW = new InjectionToken<() => Date>('NAVIDAD_NOW', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
export const NAVIDAD_RANDOM = new InjectionToken<() => number>('NAVIDAD_RANDOM', {
  providedIn: 'root',
  factory: () => Math.random,
});

function localDay(isoDay: string): Date {
  const [year, month, day] = isoDay.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** ¿Toca mostrar Navidad en esta fecha? `start` inclusivo, `end` exclusivo, hora local. */
export function isNavidadActive(now: Date, config: NavidadConfig = NAVIDAD_CONFIG): boolean {
  if (!config.enabled) return false;
  const time = now.getTime();
  return time >= localDay(config.start).getTime() && time < localDay(config.end).getTime();
}

/** ¿Esta URL lleva nieve y guirnalda? Con `snowEverywhere`, todas; si no, las de entrada. */
export function isSnowRoute(url: string, config: NavidadConfig = NAVIDAD_CONFIG): boolean {
  if (config.snowEverywhere) return true;
  const path = url.split(/[?#]/)[0] || '/';
  return NAVIDAD_SNOW_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
}
