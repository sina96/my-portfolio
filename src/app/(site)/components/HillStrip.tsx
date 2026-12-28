"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/app/(main)/hooks/useTheme";
import { buildStrip, drawStrip, STRIP_CELL } from "./hillStripCanvas";
import type { Strip } from "./hillStripCanvas";

const TICK_MS = 400;

/** The pixel hills above every page. Decorative; a plain CSS sky stands in until the canvas is painted. */
export function HillStrip() {
  const { theme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrapper = box.current, target = canvas.current;
    const context = target?.getContext("2d");
    if (!wrapper || !target || !context || !theme) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let strip: Strip | null = null;
    let tick = 0;
    let visible = true;
    let timer: number | undefined;

    const paint = () => { if (strip) drawStrip(context, strip, tick); };
    function schedule(): void {
      const run = Boolean(strip) && visible && !document.hidden && !reduced.matches;
      if (run && timer === undefined) timer = window.setInterval(() => { tick += 1; paint(); }, TICK_MS);
      else if (!run) { window.clearInterval(timer); timer = undefined; }
    }

    const resize = new ResizeObserver(([{ contentRect }]) => {
      const width = Math.ceil(contentRect.width / STRIP_CELL), height = Math.ceil(contentRect.height / STRIP_CELL);
      // Zero-sized before layout and in print; the next resize rebuilds.
      if (width < 60 || height < 10 || (strip?.width === width && strip.height === height)) return;
      strip = buildStrip(width, height, theme);
      target.width = width;
      target.height = height;
      target.style.width = `${width * STRIP_CELL}px`;
      target.style.height = `${height * STRIP_CELL}px`;
      paint();
      wrapper.dataset.painted = "";
      schedule();
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
    resize.observe(wrapper);
    intersection.observe(wrapper);
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      window.clearInterval(timer);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [theme]);

  return <div ref={box} className="site-hills" aria-hidden="true"><canvas ref={canvas} /></div>;
}
