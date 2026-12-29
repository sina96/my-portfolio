"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { finishThemeTransition, getTheme, getThemeTransition, reportThemeFrame, subscribeToTheme, themeFrameAt } from "@/lib/theme";
import type { Theme } from "@/lib/theme";
import { buildStrip, drawStrip, STRIP_CELL } from "./hillStripCanvas";
import type { Strip } from "./hillStripCanvas";

const TICK_MS = 400;

/**
 * The pixel hills above every page. Decorative; a plain CSS sky stands in until the canvas is painted.
 * On the homepage a theme change plays as a ten-frame sunset or sunrise.
 */
export function HillStrip() {
  const home = usePathname() === "/";
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // A layout effect, so leaving the homepage finishes a running sunset before the next page is painted.
  useLayoutEffect(() => {
    const wrapper = box.current, target = canvas.current;
    const context = target?.getContext("2d");
    if (!wrapper || !target || !context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let size: { width: number; height: number } | null = null;
    let strips: Partial<Record<Theme, Strip>> = {};
    let tick = 0;
    let step: number | null = null;
    let visible = true;
    let timer: number | undefined;
    let prepare: number | undefined;
    let frame = 0;

    function strip(theme: Theme): Strip | null {
      return size && (strips[theme] ??= buildStrip(size.width, size.height, theme));
    }
    function paint(): void {
      const theme = getTheme();
      const current = theme && strip(step === null ? theme : "light");
      if (!context || !current) return;
      const night = step === null ? null : strip("dark");
      drawStrip(context, current, tick, night && step !== null ? { night, step } : undefined);
    }
    function schedule(): void {
      const run = Boolean(size) && visible && !document.hidden && !reduced.matches;
      if (run && timer === undefined) timer = window.setInterval(() => { tick += 1; paint(); }, TICK_MS);
      else if (!run) { window.clearInterval(timer); timer = undefined; }
    }

    let painted: { started: number; step: number } | null = null;
    function advance(now: number): void {
      frame = 0;
      const transition = getThemeTransition();
      if (!transition) return;
      const next = themeFrameAt(transition, now);
      if (painted?.started !== transition.started || painted.step !== next) {
        step = next;
        paint();
        painted = { started: transition.started, step: next };
        // A reversal starts from the frame that is on screen.
        reportThemeFrame(transition.started, next);
        if (wrapper) wrapper.dataset.twilightStep = String(next);
      }
      if (next !== transition.to) frame = requestAnimationFrame(advance);
    }
    function onTheme(): void {
      if (home && getThemeTransition()) {
        frame ||= requestAnimationFrame(advance);
        return;
      }
      step = null;
      delete wrapper?.dataset.twilightStep;
      paint();
    }

    const resize = new ResizeObserver(([{ contentRect }]) => {
      const width = Math.ceil(contentRect.width / STRIP_CELL), height = Math.ceil(contentRect.height / STRIP_CELL);
      // Zero-sized before layout and in print; the next resize rebuilds.
      if (width < 60 || height < 10 || (size?.width === width && size.height === height)) return;
      size = { width, height };
      strips = {};
      target.width = width;
      target.height = height;
      target.style.width = `${width * STRIP_CELL}px`;
      target.style.height = `${height * STRIP_CELL}px`;
      paint();
      wrapper.dataset.painted = "";
      schedule();
      if (!home) return;
      // Draw the other half of the day in advance, so the first frame of a sunset is on time.
      delete wrapper.dataset.themeReady;
      window.clearTimeout(prepare);
      prepare = window.setTimeout(() => { strip("light"); strip("dark"); wrapper.dataset.themeReady = ""; }, 200);
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
    const unsubscribe = subscribeToTheme(onTheme);
    resize.observe(wrapper);
    intersection.observe(wrapper);
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(prepare);
      cancelAnimationFrame(frame);
      unsubscribe();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      reduced.removeEventListener("change", schedule);
      delete wrapper.dataset.themeReady;
      delete wrapper.dataset.twilightStep;
      if (home) finishThemeTransition();
    };
  }, [home]);

  return <div ref={box} className="site-hills" aria-hidden="true"><canvas ref={canvas} /></div>;
}
