/* Lifetime tracking for the corporate engine: everything it attaches outside
   its own DOM goes through here, so dispose() can release it all at once. */
export function kit() {
  const ctl = new AbortController();
  const signal = ctl.signal;
  const timers = new Set();
  const intervals = new Set();
  const frames = new Set();
  const cleanups = [];
  let dead = false;

  const on = (target, type, fn, opts) => {
    if (dead) return;
    // The engine mounts after the window has loaded: run "load" handlers right away.
    if (target === window && type === "load" && document.readyState === "complete") {
      const id = window.setTimeout(() => !dead && fn(new Event("load")));
      timers.add(id);
      return;
    }
    const o = typeof opts === "object" && opts ? { ...opts, signal } : { capture: !!opts, signal };
    target.addEventListener(type, fn, o);
  };
  const tracked = (Base) =>
    class extends Base {
      constructor(...args) {
        super(...args);
        cleanups.push(() => this.disconnect());
      }
    };

  return {
    addEventListener: (type, fn, opts) => on(window, type, fn, opts),
    don: (type, fn, opts) => on(document, type, fn, opts),
    setTimeout(fn, ms, ...args) {
      if (dead) return 0;
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn(...args);
      }, ms);
      timers.add(id);
      return id;
    },
    setInterval(fn, ms, ...args) {
      if (dead) return 0;
      const id = window.setInterval(fn, ms, ...args);
      intervals.add(id);
      return id;
    },
    requestAnimationFrame(fn) {
      if (dead) return 0;
      const id = window.requestAnimationFrame((t) => {
        frames.delete(id);
        if (!dead) fn(t);
      });
      frames.add(id);
      return id;
    },
    IntersectionObserver: tracked(window.IntersectionObserver),
    ResizeObserver: tracked(window.ResizeObserver),
    MutationObserver: tracked(window.MutationObserver),
    lenis: (Base) =>
      class extends Base {
        constructor(...args) {
          super(...args);
          cleanups.push(() => this.destroy());
        }
      },
    ac(ctx) {
      cleanups.push(() => ctx.close?.());
      return ctx;
    },
    dispose() {
      dead = true;
      ctl.abort();
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      frames.forEach(cancelAnimationFrame);
      cleanups.splice(0).forEach((fn) => {
        try {
          fn();
        } catch {}
      });
    },
  };
}
