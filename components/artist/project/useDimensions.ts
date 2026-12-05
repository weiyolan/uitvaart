"use client";
import { useEffect, useState, type RefObject } from "react";

type Dimensions = { width?: number; height?: number; top?: number; bottom?: number };

/** Port of the old utils/useDimensions: bounding box of `ref`, refreshed on window resize. */
export default function useDimensions(ref: RefObject<HTMLElement | null>, options?: { margin?: boolean }): Dimensions {
  const [dimensions, setDimensions] = useState<Dimensions>({});

  useEffect(() => {
    function handleResize() {
      const el = ref.current;
      if (!el) return;
      const { width, height, y } = el.getBoundingClientRect();
      let marginTop = 0;
      let marginBottom = 0;
      if (options?.margin) {
        const styles = window.getComputedStyle(el);
        marginTop = parseFloat(styles.marginTop);
        marginBottom = parseFloat(styles.marginBottom);
      }
      setDimensions({ width, height, top: y - marginTop, bottom: y + height + marginBottom });
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  return dimensions;
}
