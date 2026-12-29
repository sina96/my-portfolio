import { fadesOut, generateHills, generateMoon, generateSky, generateStars, generateSun, getTwilightFrame } from "@/app/(site)/utils/hillScene";
import type { Glint, Raster, Star } from "@/app/(site)/utils/hillScene";
import type { Theme } from "@/lib/theme";

/** CSS pixels per art pixel. */
export const STRIP_CELL = 3;
/** Strips with at least this many rows have room for the sun and moon above the crest. */
const TALL = 42;

interface StripCloud { image: HTMLCanvasElement; x: number; y: number; speed: number }

export interface Strip {
  width: number;
  height: number;
  sky: HTMLCanvasElement;
  land: HTMLCanvasElement;
  fade: HTMLCanvasElement;
  body: { image: HTMLCanvasElement; x: number; y: number };
  clouds: StripCloud[];
  stars: Star[];
  glints: Glint[];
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

/**
 * The generated clouds that fit a strip of this many rows. By day the sky is never empty: if all are too tall, the
 * lowest one is used, and its lower edge goes behind the hills.
 */
export function pickClouds(clouds: Raster[], height: number, theme: Theme): Raster[] {
  const small = clouds.filter((cloud) => cloud.height < height * (height >= TALL ? .36 : .45));
  return small.length || theme === "dark" ? small : [...clouds].sort((a, b) => a.height - b.height).slice(0, 1);
}

/**
 * Compose a shallow strip from the shared generator. The relief is taller than the strip and cropped at the crest,
 * because shrinking it to this height would flatten the hills.
 */
export function buildStrip(width: number, height: number, theme: Theme): Strip {
  const palette = theme === "dark" ? "night" : "day";
  const sceneHeight = Math.max(height, Math.min(Math.round(height * 2.7), width));
  const top = Math.max(0, Math.min(sceneHeight - height, Math.round(sceneHeight * .57 - height * .5)));
  const crop = { width, height, top, sceneHeight };
  const { land, crest, clouds: generated, glints } = generateHills(palette, crop);
  const bodyX = Math.round(width * .84) - 12;

  const [fade, fadeContext] = layer(width, height);
  crest.forEach((row, x) => {
    // The hills dither away to nothing, so the page colour shows through whatever it is.
    for (let y = row; y < height; y += 1) if (fadesOut(x, y, crop)) fadeContext.fillRect(x, y, 1, 1);
  });

  // Few generated clouds fit, so repeat them if needed.
  const small = pickClouds(generated, height, theme);
  const count = height >= TALL && width >= 160 ? 4 : 2;
  const clouds = small.length ? Array.from({ length: count }, (_, index) => small[index % small.length]) : [];
  const cloudSky = Math.max(1, height * .375);
  return {
    width, height, fade, glints,
    land: toCanvas(land),
    sky: toCanvas(generateSky(palette, width, height)),
    body: {
      image: toCanvas(theme === "dark" ? generateMoon() : generateSun()),
      x: bodyX,
      // Without room above the crest, the sun or moon sits behind it.
      y: height >= TALL ? 2 : crest[bodyX + 12] - 14,
    },
    clouds: clouds.map((raster, index) => ({
      image: toCanvas(raster),
      x: (index + .3) * width * .8 / count - raster.width / 2,
      y: Math.round(1 + index * .4 % 1 * Math.max(1, cloudSky - raster.height)),
      speed: .25 + index * .12,
    })),
    stars: theme === "dark" ? generateStars(crest, top, bodyX) : [],
  };
}

/**
 * Paint one frame. `tick` counts animation steps and moves clouds, stars and glints. With `dusk`, `strip` is
 * the day and the frame is one of the ten between day (0) and night (9).
 */
export function drawStrip(context: CanvasRenderingContext2D, strip: Strip, tick: number, dusk?: { night: Strip; step: number }): void {
  const { width, height } = strip;
  const night = dusk?.night;
  const frame = dusk && getTwilightFrame(dusk.step);
  const faded = (alpha: number, paint: () => void) => {
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    paint();
    context.globalAlpha = 1;
  };
  const nightAlpha = frame?.night ?? 0;

  context.clearRect(0, 0, width, height);
  context.drawImage(strip.sky, 0, 0);
  if (night && frame) {
    faded(nightAlpha, () => context.drawImage(night.sky, 0, 0));
    faded(frame.tintOpacity, () => { context.fillStyle = frame.tint; context.fillRect(0, 0, width, height); });
  }

  const stars = night && frame ? night.stars.slice(0, Math.round(night.stars.length * frame.stars)) : strip.stars;
  for (const { x, y, fill, shape, twinkles } of stars) {
    if (y < 0 || (twinkles && (tick + x) % 11 === 0)) continue;
    context.fillStyle = fill;
    context.fillRect(x, y, shape === "double" ? 2 : 1, 1);
    if (shape === "plus") faded(.43, () => {
      context.fillRect(x - 1, y, 3, 1);
      context.fillRect(x, y - 1, 1, 3);
    });
  }

  // The sun and moon travel along the same arc; at the end of it they are below the hills.
  const body = ({ body: { image, x, y } }: Strip, descent: number) => {
    if (descent < 1) context.drawImage(image, x + Math.round(width * .055 * descent), y + Math.round(height * .95 * descent ** 1.7));
  };
  body(strip, frame?.sun ?? 0);
  if (night && frame) body(night, frame.moon);

  const clouds = (layer: Strip) => {
    for (const { image, x, y, speed } of layer.clouds) {
      context.drawImage(image, Math.round((x + image.width + tick * speed) % (width + image.width)) - image.width, y);
    }
  };
  faded(1 - nightAlpha, () => clouds(strip));
  if (night) faded(nightAlpha, () => clouds(night));

  context.drawImage(strip.land, 0, 0);
  if (night) faded(nightAlpha, () => context.drawImage(night.land, 0, 0));
  (night && nightAlpha > .5 ? night : strip).glints.forEach(({ x, y, fill }, index) => {
    if ((tick + index * 5) % 24 > 2) return;
    context.fillStyle = fill;
    context.fillRect(x, y, 1, 1);
  });
  context.globalCompositeOperation = "destination-out";
  context.drawImage(strip.fade, 0, 0);
  context.globalCompositeOperation = "source-over";
}
