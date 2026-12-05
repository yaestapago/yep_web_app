# Navidad

Decoración de temporada de la web: nieve y guirnalda en las pantallas de entrada (login, registro,
recuperar y restablecer contraseña, onboarding) y un muñeco de nieve que cruza la parte inferior de
toda la app de vez en cuando. Diseño común con la landing: `docs/design-system/navidad/` del meta-repo.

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
| `navidad.config.ts` | Fechas, rutas con nieve, colores de temporada, tiempos del muñeco. |
| `navidad.ts` | Componente raíz `yep-navidad`: decide qué se ve según fecha, ruta y `prefers-reduced-motion`. |
| `snow/` | Canvas de nieve (rAF, se pausa con la pestaña oculta, ~75 copos; la mitad en celular). |
| `garland/` | Guirnalda de bombillos en el borde superior (≤ 20 px, sin puntero). |
| `snowman/` | Muñeco que camina. `snowman.svg` es el dibujo suelto (mismo que el inline del componente). |

- Nada recibe foco ni clics salvo el muñeco (al tocarlo dice «¡Felices fiestas!»). Todo `aria-hidden`.
- Capas: guirnalda y muñeco en z-index 12, nieve en 11: encima del contenido, por debajo del botón
  «Validar pago» (15), de Zaira (18), del menú lateral en celular (20/30) y de modales (1000).
- Con `prefers-reduced-motion: reduce` no hay nieve ni muñeco y la guirnalda no parpadea.
- Colores: tinta, verde y lima salen de `--brand-*`; rojo, zanahoria, nieve y papel están en
  `NAVIDAD_PALETTE` y se publican como `--navidad-*` (para no tocar `styles.scss`).
- Si cambias el dibujo del muñeco, cámbialo en `snowman/navidad-snowman.html`, en `snowman/snowman.svg`
  y en `docs/design-system/navidad/snowman.svg` (la landing usa ese).

## Revisarlo

`?navidad=demo` en cualquier URL (p. ej. `/login?navidad=demo`) hace que el muñeco aparezca al segundo,
vuelva cada 4 s y siempre salude. Se lee una vez al cargar la app; no cambia nada más.
