export interface Disposer {
  readonly size: number;
  add(cleanup: () => void): void;
  listen(target: EventTarget, type: string, handler: EventListener, options?: AddEventListenerOptions): void;
  setInterval(handler: () => void, ms: number): void;
  setTimeout(handler: () => void, ms: number): void;
  dispose(): void;
}

export function createDisposer(): Disposer {
  let cleanups: Array<() => void> = [];

  const add = (cleanup: () => void): void => {
    cleanups.push(cleanup);
  };

  return {
    get size() {
      return cleanups.length;
    },
    add,
    listen(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      add(() => target.removeEventListener(type, handler, options));
    },
    setInterval(handler, ms) {
      const id = setInterval(handler, ms);
      add(() => clearInterval(id));
    },
    setTimeout(handler, ms) {
      const id = setTimeout(handler, ms);
      add(() => clearTimeout(id));
    },
    dispose() {
      const pending = cleanups.reverse();
      cleanups = [];
      for (const cleanup of pending) cleanup();
    },
  };
}
