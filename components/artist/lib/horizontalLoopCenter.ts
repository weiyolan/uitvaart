// Official GSAP seamless-loop helper, "center" variant
// (https://gsap.com/docs/v3/HelperFunctions/helpers/seamlessLoop), trimmed to what the
// lightbox thumbnail strip uses (paused loop, centred on a container, driven by toIndex).
// The window-resize listener and the Draggable are intentionally gone — the consumer
// rebuilds the loop on breakpoint changes — and everything is created inside a
// gsap.context, so `loop.revertLoop()` puts the thumbnails back exactly as they were.
import { gsap } from "./gsap";

export type HorizontalLoop = gsap.core.Timeline & {
  toIndex: (index: number, vars?: gsap.TweenVars) => gsap.core.Tween | gsap.core.Timeline;
  closestIndex: (setCurrent?: boolean) => number;
  revertLoop: () => void;
};

export function horizontalLoop(itemsIn: Element[], config: { paused?: boolean; center: Element }): HorizontalLoop {
  const items = gsap.utils.toArray<HTMLElement>(itemsIn);
  const ctx = gsap.context(() => {});
  let tl!: gsap.core.Timeline;

  ctx.add(() => {
    const length = items.length;
    const startX = items[0].offsetLeft;
    const times: number[] = [];
    const widths: number[] = [];
    const spaceBefore: number[] = [];
    const xPercents: number[] = [];
    const pixelsPerSecond = 100;
    const snap = gsap.utils.snap(1);
    const container = (gsap.utils.toArray(config.center)[0] as HTMLElement) || (items[0].parentNode as HTMLElement);
    let curIndex = 0;
    let totalWidth = 0;
    let timeWrap: (v: number) => number = (v) => v;

    tl = gsap.timeline({
      paused: config.paused,
      defaults: { ease: "none" },
      onReverseComplete: () => {
        tl.totalTime(tl.rawTime() + tl.duration() * 100);
      },
    });

    const getTotalWidth = () =>
      items[length - 1].offsetLeft +
      (xPercents[length - 1] / 100) * widths[length - 1] -
      startX +
      spaceBefore[0] +
      items[length - 1].offsetWidth * (gsap.getProperty(items[length - 1], "scaleX") as number);

    // measure
    let b1 = container.getBoundingClientRect();
    items.forEach((el, i) => {
      widths[i] = parseFloat(gsap.getProperty(el, "width", "px") as string);
      xPercents[i] = snap((parseFloat(gsap.getProperty(el, "x", "px") as string) / widths[i]) * 100 + (gsap.getProperty(el, "xPercent") as number));
      const b2 = el.getBoundingClientRect();
      spaceBefore[i] = b2.left - (i ? b1.right : b1.left);
      b1 = b2;
    });
    gsap.set(items, { xPercent: (i: number) => xPercents[i] });
    totalWidth = getTotalWidth();

    // build the timeline
    for (let i = 0; i < length; i++) {
      const item = items[i];
      const curX = (xPercents[i] / 100) * widths[i];
      const distanceToStart = item.offsetLeft + curX - startX + spaceBefore[0];
      const distanceToLoop = distanceToStart + widths[i] * (gsap.getProperty(item, "scaleX") as number);
      tl.to(item, { xPercent: snap(((curX - distanceToLoop) / widths[i]) * 100), duration: distanceToLoop / pixelsPerSecond }, 0)
        .fromTo(
          item,
          { xPercent: snap(((curX - distanceToLoop + totalWidth) / widths[i]) * 100) },
          { xPercent: xPercents[i], duration: (curX - distanceToLoop + totalWidth - curX) / pixelsPerSecond, immediateRender: false },
          distanceToLoop / pixelsPerSecond,
        )
        .add("label" + i, distanceToStart / pixelsPerSecond);
      times[i] = distanceToStart / pixelsPerSecond;
    }
    timeWrap = gsap.utils.wrap(0, tl.duration());

    // centre the labels on the container
    const timeOffset = (tl.duration() * (container.offsetWidth / 2)) / totalWidth;
    times.forEach((_, i) => {
      times[i] = timeWrap(((tl.labels["label" + i] as number) + (tl.duration() * widths[i]) / 2 / totalWidth) - timeOffset);
    });

    const getClosest = (values: number[], value: number, wrap: number) => {
      let i = values.length,
        closest = 1e10,
        index = 0;
      while (i--) {
        let d = Math.abs(values[i] - value);
        if (d > wrap / 2) d = wrap - d;
        if (d < closest) {
          closest = d;
          index = i;
        }
      }
      return index;
    };

    const toIndex = (index: number, vars: gsap.TweenVars = {}) => {
      if (Math.abs(index - curIndex) > length / 2) index += index > curIndex ? -length : length;
      const newIndex = gsap.utils.wrap(0, length, index);
      let time = times[newIndex];
      if (time > tl.time() !== index > curIndex && index !== curIndex) {
        time += tl.duration() * (index > curIndex ? 1 : -1);
      }
      if (time < 0 || time > tl.duration()) {
        vars.modifiers = { time: timeWrap };
      }
      curIndex = newIndex;
      vars.overwrite = true;
      return vars.duration === 0 ? tl.time(timeWrap(time)) : tl.tweenTo(time, vars);
    };

    const api = tl as HorizontalLoop;
    api.toIndex = toIndex;
    api.closestIndex = (setCurrent) => {
      const index = getClosest(times, tl.time(), tl.duration());
      if (setCurrent) curIndex = index;
      return index;
    };
    api.revertLoop = () => ctx.revert();
    tl.progress(1, true).progress(0, true); // pre-render for performance
    api.closestIndex(true);
  });

  return tl as HorizontalLoop;
}
