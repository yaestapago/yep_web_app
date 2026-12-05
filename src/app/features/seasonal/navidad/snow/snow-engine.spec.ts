import { startSnow } from './snow-engine';

describe('startSnow', () => {
  function fakeContext(): CanvasRenderingContext2D {
    const noop = () => undefined;
    return {
      setTransform: noop,
      clearRect: noop,
      beginPath: noop,
      moveTo: noop,
      arc: noop,
      fill: noop,
      stroke: noop,
    } as unknown as CanvasRenderingContext2D;
  }

  it('sin contexto 2D no hace nada', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    const stop = startSnow(canvas, window);
    expect(raf).not.toHaveBeenCalled();
    stop();
    vi.restoreAllMocks();
  });

  it('anima con rAF y al detenerse cancela el cuadro y quita los listeners', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(fakeContext() as never);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const addWindow = vi.spyOn(window, 'addEventListener');
    const removeWindow = vi.spyOn(window, 'removeEventListener');
    const addDoc = vi.spyOn(document, 'addEventListener');
    const removeDoc = vi.spyOn(document, 'removeEventListener');

    const stop = startSnow(canvas, window);
    expect(raf).toHaveBeenCalledTimes(1);
    expect(addWindow).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(addDoc).toHaveBeenCalledWith('visibilitychange', expect.any(Function));

    stop();
    expect(cancel).toHaveBeenCalledWith(7);
    expect(removeWindow).toHaveBeenCalledWith('resize', addWindow.mock.calls[0][1]);
    expect(removeDoc).toHaveBeenCalledWith('visibilitychange', addDoc.mock.calls[0][1]);
    vi.restoreAllMocks();
  });

  it('se pausa con la pestaña oculta', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(fakeContext() as never);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(3);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);

    const stop = startSnow(canvas, window);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancel).toHaveBeenCalledWith(3);

    stop();
    vi.restoreAllMocks();
  });
});
