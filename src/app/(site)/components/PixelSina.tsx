"use client";

import { useEffect, useRef, useState } from "react";
import { SINA_FACE, SINA_LAPTOP } from "./pixelSinaArt";

function Sprite({ waving }: Readonly<{ waving: boolean }>) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <g className="site-mini-face">
        {SINA_FACE.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}
      </g>
      {waving && <path className="site-mini-wave" fill="#f3b883" d="M21 7h1v2h1v3h-1v2h-2v-2h-1v-2h1V8h1z" />}
      {SINA_LAPTOP.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}
    </svg>
  );
}

/** A clickable mascot that waves and says the next greeting. */
export function PixelSina({ greetings }: Readonly<{ greetings: readonly string[] }>) {
  const [greeting, setGreeting] = useState("");
  const [play, setPlay] = useState(0);
  const next = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function sayHi(): void {
    window.clearTimeout(timer.current);
    setGreeting(greetings[next.current % greetings.length]);
    next.current++;
    setPlay(next.current);
    timer.current = window.setTimeout(() => setGreeting(""), 2000);
  }

  return (
    <div className="site-sina">
      <button type="button" aria-label="Say hi" onClick={sayHi}>
        {/* Remount only the sprite, not the focused button or the live region. */}
        <Sprite key={play} waving={play > 0} />
      </button>
      <span className="site-sina-greeting" aria-live="polite">{greeting}</span>
    </div>
  );
}
