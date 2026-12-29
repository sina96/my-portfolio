// Pixel-art technique and palettes ported from the sketch for the earlier XP design (in git history).
// All sizes and positions are in art pixels.
const SEED = 1987;
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const th = (x: number, y: number) => (BAYER[y & 3][x & 3] + 0.5) / 16;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mulberry = (seed: number) => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

function pick(palette: readonly string[], t: number, x: number, y: number): string {
  const fraction = clamp(t, 0, 0.9999) * (palette.length - 1);
  const index = Math.floor(fraction);
  return palette[fraction - index > th(x, y) ? index + 1 : index];
}

/** `clouds` lists the width of each cloud and its height as a percentage of that. */
const THEMES = {
  day: {
    sky:   ["#1747b8", "#2160d2", "#3479e0", "#4f93ea", "#76b0f1", "#a6cdf6", "#cfe4f8"],
    back:  ["#9cc488", "#86b674", "#6fa560", "#5c944f"],
    hill:  ["#b9e06a", "#94d044", "#74bd30", "#58a524", "#428c1b", "#2f7314", "#215a0e"],
    cloud: ["#ffffff", "#f3f8fd", "#e1edf9", "#c7dbef", "#a9c4e2"], cloudAlpha: 1,
    clouds: [[24, 30], [30, 36], [40, 44], [34, 40], [52, 48], [46, 46], [60, 50]], cloudSpacing: 36, maxClouds: 7,
    glint: "#e6ff9a", maxGlints: 70,
  },
  night: {
    sky:   ["#03061a", "#060c26", "#0a1433", "#0f1d44", "#162856", "#1e3567", "#2a4677"],
    back:  ["#22403f", "#1c3636", "#162d2d", "#112424"],
    hill:  ["#2f5a3a", "#264d31", "#1f4229", "#183722", "#122c1b", "#0d2214", "#08190e"],
    cloud: ["#4a5d8c", "#3e507d", "#33446d", "#29395e", "#202e50"], cloudAlpha: .55,
    clouds: [[30, 36], [44, 44], [56, 50]], cloudSpacing: 55, maxClouds: 5,
    glint: "#d8f56a", maxGlints: 45,
  },
};

// The relief on a 200-column reference: a big round crest left of centre, a distant hill line on the right.
const frontY = (x: number) => 66 + 40 * (1 - Math.exp(-(((x - 62) / (x < 62 ? 55 : 85)) ** 2))) + 0.8 * Math.sin(x * 0.11);
const backY  = (x: number) => 84 - 16 * Math.exp(-(((x - 165) / 40) ** 2)) + 1.5 * Math.sin(x * 0.09);

type Palette = (typeof THEMES)[keyof typeof THEMES];
type HillPalette = keyof typeof THEMES;
type Pixel = string | readonly [number, number, number, number] | null;

export interface Raster {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** The part of the relief that a strip shows: `height` rows from `top`, out of `sceneHeight`. */
export interface HillCrop {
  width: number;
  height: number;
  top: number;
  sceneHeight: number;
}

/** One lit pixel of grass. */
export interface Glint {
  x: number;
  y: number;
  fill: string;
}

export interface Star {
  x: number;
  y: number;
  fill: string;
  shape: "single" | "double" | "plus";
  twinkles: boolean;
}

function paint(width: number, height: number, pixel: (x: number, y: number) => Pixel): Raster {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = pixel(x, y);
      if (!value) continue;
      const [r, g, b, a = 255] = typeof value === "string" ? rgb(value) : value;
      pixels.set([r, g, b, a], (y * width + x) * 4);
    }
  }
  return { width, height, pixels };
}

/** Whether a pixel of a strip is left out, so its lower half dithers away to nothing. `top` keeps the pattern in step with the hills. */
export function fadesOut(x: number, y: number, { height, top }: Pick<HillCrop, "height" | "top">): boolean {
  return 1 - (height - 1 - y) / (height / 2) > th(x, y + top);
}

function cloudImage(T: Palette, rng: () => number, cw: number, ch: number): Raster {
  const blobs: [number, number, number, number][] = [];
  const n = 3 + (rng() * 3 | 0);
  for (let i = 0; i < n; i++) { const r = ch * (0.22 + rng() * 0.18);
    blobs.push([cw * (0.14 + 0.72 * i / (n - 1)), ch * 0.66, r * 1.5, r]); }
  for (let k = 0; k < 2; k++) { const r = ch * (0.28 + rng() * 0.14);
    blobs.push([cw * (0.3 + rng() * 0.4), ch * 0.46, r * 1.25, r]); }
  const base = ch * 0.84;
  return paint(cw, ch, (x, y) => {
    let v = -1;
    for (const [bx, by, rx, ry] of blobs) v = Math.max(v, 1 - ((x - bx) / rx) ** 2 - ((y - by) / ry) ** 2);
    if (v <= 0 || (y > base && th(x, y) < 0.7)) return null;
    if (v < 0.18 && v / 0.18 < th(x, y)) return null;          // dithered fluffy edge
    const c = rgb(pick(T.cloud, y / ch * 0.9 + (1 - v) * 0.25 - 0.1, x, y));
    return [...c, Math.round(255 * T.cloudAlpha)];
  });
}

/** The sky of a strip this many rows high, with the full gradient compressed into it. */
export function generateSky(name: HillPalette, width: number, height: number): Raster {
  const horizon = Math.round(height * 1.5) * .68;
  return paint(width, height, (x, y) => pick(THEMES[name].sky, y / horizon, x, y));
}

/**
 * The hills with a transparent sky, the first land row of each column, and the clouds and glints that go with them.
 * Rows count from the top of the crop. Some glints lie below it: the strip lights them up by their place in the list.
 */
export function generateHills(name: HillPalette, { width, height, top, sceneHeight }: HillCrop) {
  const T = THEMES[name];
  const rng = mulberry(SEED);
  const reliefX = (x: number) => x * 200 / width;
  const columns = Array.from({ length: width }, (_, x) => x);
  const front = columns.map((x) => sceneHeight * (.57 + (frontY(reliefX(x)) - 66) * .0035));
  const back = columns.map((x) => sceneHeight * (.59 + (backY(reliefX(x)) - 68) * .004));

  const land = paint(width, height, (x, row) => {
    const y = row + top, fy = front[x], by = back[x], tx = reliefX(x);
    if (y >= fy) {
      const depth = (y - fy) / (sceneHeight - fy + 1), side = clamp((tx - 30) / 170);
      let t = 0.12 + 0.38 * depth + 0.42 * side + 0.07 * Math.sin(x * 0.05 + y * 0.13);
      if (y - fy < 1.2 && tx < 150) t -= 0.25; // Sunlit crest rim.
      return pick(T.hill, t, x, y);
    }
    return y >= by ? pick(T.back, (y - by) / 14 + clamp((tx - 120) / 160) * 0.3, x, y) : null;
  });

  const cloudCount = Math.min(T.maxClouds, Math.max(2, Math.round(width / T.cloudSpacing) + 1));
  const clouds = Array.from({ length: cloudCount }, (_, i) => {
    const [size, percentage] = T.clouds[i % T.clouds.length];
    const cloudWidth = Math.round(size * Math.min(width / 150, 1.2));
    return cloudImage(T, rng, cloudWidth, Math.round(cloudWidth * percentage / 100));
  });

  // Unused draws, here and below, keep every glint where it has always been.
  rng(); rng();
  const glints: Glint[] = [];
  const glintCount = Math.min(T.maxGlints, Math.ceil(T.maxGlints * width * sceneHeight / 25_000));
  for (let i = 0; i < glintCount; i += 1) {
    const x = rng() * width | 0;
    const y = Math.ceil(front[x]) + 2 + (rng() * (sceneHeight - front[x] - 2) | 0);
    if (y >= sceneHeight) continue;
    glints.push({ x, y: y - top, fill: T.glint });
    rng(); rng();
  }

  return { land, crest: columns.map((x) => Math.ceil(Math.min(front[x], back[x])) - top), clouds, glints };
}

/**
 * Stars above the crest, clear of a moon that starts at column `moonX`. Some are in the `top` rows cropped off the
 * strip: a sunset brings them out in the order of the list.
 */
export function generateStars(crest: number[], top: number, moonX: number): Star[] {
  const rng = mulberry(SEED ^ 0x73746172);
  const width = crest.length;
  const skyCells = crest.reduce((sum, row) => sum + row + top - 1, 0);
  const total = Math.round(skyCells * 9 / 17_500);
  const skyHeight = Math.floor(skyCells / width);
  const columns = Math.min(total, Math.max(1, Math.round(Math.sqrt(total * width / Math.max(1, skyHeight)))));
  const rows = Math.ceil(total / columns);
  const stars: Star[] = [];

  // Jitter within strata, then reject occupied or clipped positions. Try other strata if needed.
  for (let attempt = 0; stars.length < total && attempt < rows * columns * 10; attempt++) {
    const stratum = attempt % (rows * columns);
    const x = Math.floor((stratum % columns + .1 + .8 * rng()) * width / columns);
    const row = Math.floor(stratum / columns);
    const y = Math.floor((row + .1 + (row === 0 ? .65 : .8) * rng()) / rows * skyHeight) - top;
    if (x < 1 || x + 2 >= width || y + top < 1 || y + 2 >= Math.min(crest[x - 1], crest[x], crest[x + 1])) continue;
    if (x + 2 > moonX && x - 1 < moonX + 25 && y > 0 && y < 28) continue;
    if (stars.some((star) => Math.hypot(star.x - x, star.y - y) < 6)) continue;
    stars.push({ x, y, fill: rng() < .5 ? "#c9d6ff" : "#a3b7ea", shape: "single", twinkles: false });
  }

  // Shuffle styling separately so larger stars and twinkles don't gather in the first row.
  const order = [...stars];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Bright crosses stay out of the top left corner.
  const inCorner = ({ x, y }: Star) => x < 41 && y + top < 45;
  order.sort((a, b) => Number(inCorner(a)) - Number(inCorner(b)));
  const plusCount = Math.min(5, Math.round(stars.length / 9));
  const twinkleCount = Math.round(stars.length * .18);
  order.forEach((star, i) => {
    if (i < plusCount && !inCorner(star)) {
      star.shape = "plus";
      star.fill = "#fff7d6";
    } else if (i < plusCount + twinkleCount) {
      star.shape = "double";
    }
    star.twinkles = i < twinkleCount;
  });
  return stars;
}

/** Pixel moon with two craters and a dithered halo. */
export function generateMoon(): Raster {
  return paint(25, 25, (x, y) => {
    const d = Math.hypot(x - 12, y - 12);
    if (d <= 7) {
      const crater = Math.hypot(x - 10, y - 14) < 2 || Math.hypot(x - 15, y - 11) < 1.3;
      return crater ? "#d9cfa8" : (x > 15 && th(x, y) < 0.5 ? "#e4dab6" : "#f6efd0");
    }
    return d <= 12 && (d - 7) / 5 < th(x, y) * 0.9 ? [246, 239, 208, 40] : null;
  });
}

/** Original pixel sun with a seeded, dithered outer glow. */
export function generateSun(): Raster {
  const next = mulberry(SEED);
  return paint(25, 25, (x, y) => {
    const d = Math.hypot(x - 12, y - 12);
    if (d <= 7) return d > 6 ? "#fff5bf" : "#ffd478";
    const dx = Math.abs(x - 12), dy = Math.abs(y - 12);
    if ((Math.min(dx, dy) === 0 && d >= 9 && d <= 10) || (dx === dy && dx === 7)) return "#ffdc82";
    const glow = next();
    if (d < 12 && glow < (12 - d) / 9) return [255, 194, 91, 95];
    return null;
  });
}

const TWILIGHT = [
  ["#ffc27d", 0], ["#ffc079", .37], ["#ff995e", .63], ["#ec7688", .71], ["#bc699e", .67],
  ["#8264b5", .58], ["#524b9e", .48], ["#343877", .30], ["#292e64", .15], ["#151c42", 0],
] as const;

/** Ten reversible frames shared by dawn and dusk. */
export function getTwilightFrame(step: number) {
  const index = Math.round(clamp(step, 0, 9));
  const [tint, tintOpacity] = TWILIGHT[index];
  return {
    tint, tintOpacity,
    night: index / 9,
    stars: clamp((index - 3) / 5),
    sun: Math.min(1, index / 5),
    moon: Math.min(1, (9 - index) / 5),
  };
}
