# Navidad

Decoración de temporada de la web: nieve y guirnalda (en toda la app con `snowEverywhere`), y por la
parte inferior de la pantalla, de vez en cuando, un muñeco de nieve que camina y Santa en su trineo
(nunca los dos a la vez). Los dos dicen frases de YEP. Diseño común con la landing: `docs/design-system/navidad/` del meta-repo.

## Encendido y apagado

Todo sale de `navidad.config.ts`:

```ts
export const NAVIDAD_CONFIG = { enabled: true, start: '2026-12-01', end: '2027-01-07', snowEverywhere: true };
```

- Fechas en hora local; `end` es exclusivo: **el 7 de enero de 2027 se apaga sola**, sin desplegar.
- Para apagarla antes: `enabled: false`.
- Nieve y guirnalda en toda la app: `snowEverywhere: true` (actual). Con `false`, solo en las pantallas de entrada (`NAVIDAD_SNOW_ROUTES`).
- Para el próximo año: cambia `start` y `end`.
- Fuera de fecha no se pinta nada y, como se monta con `@defer (on idle)`, su código se descarga
  aparte, después de que la app ya cargó.

## Quitarla del todo

1. Borra esta carpeta (`src/app/features/seasonal/navidad/`, y `seasonal/` si queda vacía).
2. En `src/app/app.html` borra el comentario de Navidad y la línea `@defer (on idle) { <yep-navidad /> }`.
3. En `src/app/app.ts` borra la línea `import { Navidad } from './features/seasonal/navidad/navidad';`
   y `Navidad` del arreglo `imports` del componente.

## Qué hay aquí

| Archivo | Qué es |
| --- | --- |
| `navidad.config.ts` | Fechas, rutas con nieve, colores de temporada, tiempos y frases del muñeco y de Santa. |
| `navidad.ts` | Componente raíz `yep-navidad`: decide qué se ve según fecha, ruta y `prefers-reduced-motion`. |
| `snow/` | Canvas de nieve (rAF, se pausa con la pestaña oculta, ~75 copos; la mitad en celular). |
| `garland/` | Guirnalda de bombillos en el borde superior (≤ 20 px, sin puntero). |
| `snowman/` | Muñeco que camina. `snowman.svg` es el dibujo suelto (mismo que el inline del componente). |
| `santa/` | Santa en su trineo con dos renos. `santa.svg` es el dibujo suelto (mismo que el inline). |
| `navidad-director.ts` | `NavidadDirector`: el muñeco y Santa piden el escenario y nunca salen a la vez. |

- Nada recibe foco ni clics salvo el muñeco (al tocarlo dice una frase). Todo `aria-hidden`.
- Capas: guirnalda, muñeco y Santa en z-index 12, nieve en 11: encima del contenido, por debajo del botón
  «Validar pago» (15), de Zaira (18), del menú lateral en celular (20/30) y de modales (1000).
- Con `prefers-reduced-motion: reduce` no hay nieve, ni muñeco, ni Santa, y la guirnalda no parpadea.
- Colores: tinta, verde y lima salen de `--brand-*`; rojo, zanahoria, nieve, papel, piel y café de reno están en
  `NAVIDAD_PALETTE` y se publican como `--navidad-*` (para no tocar `styles.scss`).
- Si cambias el dibujo del muñeco, cámbialo en `snowman/navidad-snowman.html`, en `snowman/snowman.svg`
  y en `docs/design-system/navidad/snowman.svg` (la landing usa ese). Igual con Santa:
  `santa/navidad-santa.html`, `santa/santa.svg` y `docs/design-system/navidad/santa.svg`.

## El muñeco y Santa

- **Muñeco**: cruza abajo; primera vez a los 15–25 s, luego cada 2–4 min. Uno de cada tres se detiene
  a la mitad, saluda y dice una frase; al tocarlo también dice una.
- **Santa**: se desliza en su trineo por la misma franja de abajo (con saltitos suaves), en 10–14 s;
  primera vez a los 45–90 s, luego cada 4–7 min. A mitad de camino va más despacio y dice una frase
  durante 3,5 s. Tiempos en `SANTA_TIMING`.
- **Frases**: `SANTA_PHRASES` y `SNOWMAN_PHRASES` en `navidad.config.ts`. Se elige una al azar sin repetir
  la anterior. Mantenlas cortas (el globo del muñeco las parte en 2 líneas como mucho; en celular
  también el de Santa).
- **Nunca a la vez**: `NavidadDirector`. Cada uno pide el escenario antes de salir; si está ocupado, espera
  `retryMs` (5 s) y vuelve a pedirlo. Quien acaba de salir cede si el otro está esperando, así se turnan.
- **Quitar solo a Santa**: borra `santa/` y, en `navidad.ts`, su import, `NavidadSanta` de `imports` y el bloque
  `@if (showSanta())`. (Para quitar toda la Navidad, ver arriba: sigue siendo borrar la carpeta.)

## Revisarlo

`?navidad=demo` en cualquier URL (p. ej. `/login?navidad=demo`): Santa sale al segundo y, cuando termina,
pasa el muñeco (que siempre saluda); luego se van turnando seguido. Se lee una vez al cargar la app;
no cambia nada más.
