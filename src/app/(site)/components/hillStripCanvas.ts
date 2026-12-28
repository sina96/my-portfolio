import { generateHillScene, generateSun } from "@/app/(main)/utils/hillScene";
import type { Raster } from "@/app/(main)/utils/hillScene";
import type { Theme } from "@/lib/theme";

/** CSS pixels per art pixel. */
export const STRIP_CELL = 3;
/** Scene units per art pixel, as used by the generator. */
const UNIT = 8;
const SEED = 1987;
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
/** Size of the generated sun and moon, in art pixels. */
const BODY = 25;
const CLOUDS = 2;

type Scene = ReturnType<typeof generateHillScene>;
interface StripCloud { image: HTMLCanvasElement; x: number; y: number; speed: number }

export interface Strip {
  width: number;
  height: number;
  /** Rows cropped off the generated scene. */
  top: number;
  sky: HTMLCanvasElement;
  land: HTMLCanvasElement;
  fade: HTMLCanvasElement;
  body: { image: HTMLCanvasElement; x: number; y: number };
  clouds: StripCloud[];
  stars: Scene["stars"];
  glints: Scene["glints"];
}

function layer(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is unavailable");
  return [canvas, context];
}

function toCanvas({ width, height, pixels }: Raster): HTMLCanvasElement {
  const [canvas, context] = layer(width, height);
  context.putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas;
}

/** First land row of each column, left to right, read from the generator's sky outline. */
function skyline({ skyPath }: Scene): number[] {
  return [...skyPath.matchAll(/V(\d+)h-/g)].map(([, y]) => Number(y) / UNIT).reverse();
}

/**
 * Compose a shallow strip from the shared generator. The relief is generated taller than the strip and
 * cropped at the crest, because shrinking the scene to this height would flatten the hills.
 */
export function buildStrip(width: number, height: number, theme: Theme): Strip {
  const palette = theme === "dark" ? "night" : "day";
  const sceneHeight = Math.max(height, Math.min(Math.round(height * 2.7), width));
  const top = Math.max(0, Math.min(sceneHeight - height, Math.round(sceneHeight * .57 - height * .5)));
  const bodyX = Math.round(width * .84) - 12;
  const generate = (rows: number, offset: number) => generateHillScene(palette, SEED, {
    width, height: rows, cellPx: STRIP_CELL, compact: false,
    moonBox: { x: bodyX * UNIT, y: (offset + 2) * UNIT, size: BODY * UNIT },
  });
  const scene = generate(sceneHeight, top);
  const crest = skyline(scene);

  const land = toCanvas(scene.land);
  const landContext = land.getContext("2d");
  const [fade, fadeContext] = layer(width, height);
  crest.forEach((row, x) => {
    landContext?.clearRect(x, 0, 1, row);
    // The lower half dithers away to nothing, so the page colour shows through whatever it is.
    for (let y = Math.max(Math.floor(height / 2), row - top); y < height; y += 1) {
      const solid = (height - 1 - y) / (height / 2);
      if (1 - solid > (BAYER[(y + top) & 3][x & 3] + .5) / 16) fadeContext.fillRect(x, y, 1, 1);
    }
  });

  // Only the smallest generated clouds fit. Repeat them if needed, so the sky is never empty by day.
  const small = scene.clouds.filter(({ raster }) => raster.height > 0 && raster.height < height * .45);
  const clouds = small.length ? Array.from({ length: CLOUDS }, (_, index) => small[index % small.length].raster) : [];
  const cloudSky = Math.max(1, height * .375);
  return {
    width, height, top, land, fade,
    // The full sky gradient, compressed into the visible rows.
    sky: toCanvas(generate(Math.round(height * 1.5), 0).land),
    body: {
      image: toCanvas(scene.moon ?? generateSun()),
      x: bodyX,
      // There is no room above the crest on a strip this shallow, so the sun or moon sits behind it.
      y: Math.round((crest[Math.min(width - 1, bodyX + 12)] ?? 0) - top - 14),
    },
    clouds: clouds.map((raster, index) => ({
      image: toCanvas(raster),
      x: (index + .3) * width * .8 / CLOUDS - raster.width / 2,
      y: Math.round(1 + index * .4 * Math.max(1, cloudSky - raster.height)),
      speed: .25 + index * .12,
    })),
    stars: scene.stars,
    glints: scene.glints,
  };
}

/** Paint one frame. `tick` counts animation steps and moves clouds, stars and glints. */
export function drawStrip(context: CanvasRenderingContext2D, strip: Strip, tick: number): void {
  const { width, height, top } = strip;
  context.clearRect(0, 0, width, height);
  context.drawImage(strip.sky, 0, 0);
  for (const { x, y, fill, shape, duration } of strip.stars) {
    const column = x / UNIT, row = y / UNIT - top;
    if (row < 0 || row >= height || (duration && (tick + column) % 11 === 0)) continue;
    context.fillStyle = fill;
    context.fillRect(column, row, shape === "double" ? 2 : 1, 1);
    if (shape === "plus") {
      context.globalAlpha = .43;
      context.fillRect(column - 1, row, 3, 1);
      context.fillRect(column, row - 1, 1, 3);
      context.globalAlpha = 1;
    }
  }
  context.drawImage(strip.body.image, strip.body.x, strip.body.y);
  for (const { image, x, y, speed } of strip.clouds) {
    context.drawImage(image, Math.round((x + image.width + tick * speed) % (width + image.width)) - image.width, y);
  }
  context.drawImage(strip.land, 0, -top);
  strip.glints.forEach(({ x, y, fill }, index) => {
    if ((tick + index * 5) % 24 > 2) return;
    context.fillStyle = fill;
    context.fillRect(x / UNIT, y / UNIT - top, 1, 1);
  });
  context.globalCompositeOperation = "destination-out";
  context.drawImage(strip.fade, 0, 0);
  context.globalCompositeOperation = "source-over";
}
