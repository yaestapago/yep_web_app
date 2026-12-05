import { ChangeDetectionStrategy, Component, input } from '@angular/core';

type BulbColor = 'green' | 'lime' | 'paper' | 'red';

/** El rojo va con moderación: uno de cada siete. */
const PATTERN: readonly BulbColor[] = ['green', 'lime', 'paper', 'green', 'red', 'lime', 'paper'];
/** Tramos de 44 px: alcanzan para pantallas de hasta ~2600 px; el resto se recorta. */
const SEGMENTS = 60;

/** Guirnalda fina en el borde superior: cable con caída y un bombillo por tramo. */
@Component({
  selector: 'yep-navidad-garland',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navidad-garland.html',
  styleUrl: './navidad-garland.scss',
})
export class NavidadGarland {
  /** Parpadeo suave; apagado con `prefers-reduced-motion`. */
  readonly animated = input(true);

  protected readonly bulbs: readonly BulbColor[] = Array.from(
    { length: SEGMENTS },
    (_, index) => PATTERN[index % PATTERN.length],
  );
}
