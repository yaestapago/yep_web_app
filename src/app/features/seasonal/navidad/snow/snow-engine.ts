import { NAVIDAD_PALETTE } from '../navidad.config';

interface Flake {
  x: number;
  y: number;
  r: number;
  /** Caída en px/s. */
  speed: number;
  /** Vaivén horizontal (amplitud en px y fase). */
  sway: number;
  phase: number;
  phaseSpeed: number;
}

/** Copos en escritorio; en pantallas angostas, la mitad. */
const DESKTOP_FLAKES = 75;
const MOBILE_BREAKPOINT = 640;

function makeFlake(width: number, height: number, anywhere: boolean): Flake {
  const big = Math.random() < 0.08;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -6,
    r: big ? 2 : 0.6 + Math.random() * 0.9,
    speed: 14 + Math.random() * 22,
    sway: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    phaseSpeed: 0.4 + Math.random() * 0.6,
  };
}

/**
 * Anima la nieve en el canvas con requestAnimationFrame. Se pausa con la pestaña oculta y
 * devuelve la función que lo detiene todo (rAF y listeners). Sin contexto 2D no hace nada.
 */
export function startSnow(canvas: HTMLCanvasElement, view: Window): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => undefined;

  const doc = view.document;
  let flakes: Flake[] = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let last: number | undefined;

  const resize = () => {
    const ratio = Math.min(view.devicePixelRatio || 1, 2);
    width = view.innerWidth;
    height = view.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const target = width < MOBILE_BREAKPOINT ? DESKTOP_FLAKES / 2 : DESKTOP_FLAKES;
    if (flakes.length > target) flakes = flakes.slice(0, target);
    while (flakes.length < target) flakes.push(makeFlake(width, height, true));
  };

  const draw = (time: number) => {
    const seconds = last === undefined ? 0 : Math.min((time - last) / 1000, 0.05);
    last = time;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (let i = 0; i < flakes.length; i++) {
      let flake = flakes[i];
      flake.y += flake.speed * seconds;
      flake.phase += flake.phaseSpeed * seconds;
      if (flake.y - flake.r > height) flake = flakes[i] = makeFlake(width, height, false);
      const x = flake.x + Math.sin(flake.phase) * flake.sway;
      context.moveTo(x + flake.r, flake.y);
      context.arc(x, flake.y, flake.r, 0, Math.PI * 2);
    }
    context.fillStyle = NAVIDAD_PALETTE.flakeFill;
    context.fill();
    context.lineWidth = 0.75;
    context.strokeStyle = NAVIDAD_PALETTE.flakeEdge;
    context.stroke();
    frame = view.requestAnimationFrame(draw);
  };

  const play = () => {
    if (frame) return;
    last = undefined;
    frame = view.requestAnimationFrame(draw);
  };
  const pause = () => {
    view.cancelAnimationFrame(frame);
    frame = 0;
  };
  const onVisibility = () => (doc.hidden ? pause() : play());

  resize();
  view.addEventListener('resize', resize);
  doc.addEventListener('visibilitychange', onVisibility);
  if (!doc.hidden) play();

  return () => {
    pause();
    view.removeEventListener('resize', resize);
    doc.removeEventListener('visibilitychange', onVisibility);
  };
}
