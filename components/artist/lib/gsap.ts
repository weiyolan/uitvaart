"use client";
/* One place that registers the GSAP plugins of the artist chapter (old _app.js).
   Import gsap & plugins from here so registration always happened. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Observer } from "gsap/Observer";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, Observer, SplitText, Draggable, InertiaPlugin, ScrollToPlugin, Flip);
}

export { gsap, ScrollTrigger, Observer, SplitText, Draggable, InertiaPlugin, ScrollToPlugin, Flip, useGSAP };
