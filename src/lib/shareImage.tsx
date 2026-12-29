import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { PNG } from "pngjs";
import { SINA_FACE, SINA_LAPTOP } from "@/app/(site)/components/pixelSinaArt";
import { generateHillScene, generateSun } from "@/app/(site)/utils/hillScene";
import type { Raster } from "@/app/(site)/utils/hillScene";
import { SITE_NAME, SITE_URL } from "./site";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** Image pixels per art pixel, and the size of the strip in art pixels. */
const CELL = 6;
const COLUMNS = SHARE_IMAGE_SIZE.width / CELL;
const ROWS = 34;
/** Rows cropped off the generated hills, so the strip shows their crest. */
const TOP = 36;
const CLOUDS = [{ x: 14, y: 3 }, { x: 92, y: 6 }];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

let hills: string | undefined;

/**
 * The day hills from the top of every page, with the same dithered lower edge, as a transparent PNG. It is put together
 * here because the strip on the page is drawn on a canvas, which the server doesn't have.
 */
function hillsPng(): string {
  if (hills) return hills;
  const generate = (height: number) => generateHillScene("day", 1987, { width: COLUMNS, height, cellPx: 3, compact: false, moonBox: { x: 0, y: 0, size: 0 } });
  const scene = generate(92), sky = generate(Math.round(ROWS * 1.5)).land;
  const crest = [...scene.skyPath.matchAll(/V(\d+)h-/g)].map(([, y]) => Number(y) / 8 - TOP).reverse();
  const clouds = scene.clouds.map(({ raster }) => raster).filter(({ height }) => height < ROWS * .45);
  const inSky = [{ raster: generateSun(), x: 166, y: 1 }, ...clouds.slice(0, CLOUDS.length).map((raster, index) => ({ raster, ...CLOUDS[index] }))];
  const pixel = ({ pixels, width, height }: Raster, x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height ? undefined : pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4);

  const image = new PNG({ width: COLUMNS * CELL, height: ROWS * CELL });
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLUMNS; x += 1) {
      // The lower half dithers away to nothing.
      if (y >= ROWS / 2 && 1 - (ROWS - 1 - y) / (ROWS / 2) > (BAYER[y & 3][x & 3] + .5) / 16) continue;
      const land = y >= crest[x];
      const color = [...pixel(land ? scene.land : sky, x, y + (land ? TOP : 0)) ?? []];
      for (const { raster, x: left, y: above } of land ? [] : inSky) {
        const [r, g, b, alpha] = pixel(raster, x - left, y - above) ?? [0, 0, 0, 0];
        [r, g, b].forEach((value, channel) => { color[channel] += (value - color[channel]) * alpha / 255; });
      }
      for (let i = 0; i < CELL * CELL; i += 1) {
        image.data.set(color, ((y * CELL + Math.floor(i / CELL)) * image.width + x * CELL + i % CELL) * 4);
      }
    }
  }
  hills = `data:image/png;base64,${PNG.sync.write(image).toString("base64")}`;
  return hills;
}

/** Charis is the open version of Charter, the site's text font. The page itself uses the one on the visitor's computer. */
const font = (weight: 400 | 700) => ({
  name: "Charis", weight, style: "normal" as const,
  data: readFileSync(path.join(process.cwd(), `src/lib/fonts/charis-sil-latin-${weight}-normal.woff`)),
});

interface ShareImageOptions {
  title: string;
  /** Shown under the title and cut off when it is too long. */
  text: string;
  /** Small text at the bottom right, such as a date. */
  note?: string;
}

/**
 * The largest title size that leaves room for two lines of text and the footer: one line at 92, two at 72, three at 56. The
 * width is a rough guess per letter, on the wide side for capitals.
 */
function titleSize(title: string): number {
  const width = [...title].reduce((sum, letter) => sum + (/[MWmw]/.test(letter) ? .95 : /\p{Lu}|[^\p{L}\p{N}\p{P}\s]/u.test(letter) ? .75 : .46), 0);
  if (width * 92 < 1100) return 92;
  return width * 72 < 1900 ? 72 : 56;
}

/** Renders a link preview that looks like the top of a page: hills, title, text, and whose site it is. */
export function shareImage({ title, text, note }: Readonly<ShareImageOptions>): ImageResponse {
  const size = titleSize(title);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fff", color: "#14204a", fontFamily: "Charis" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders native image elements via Satori. */}
      <img src={hillsPng()} alt="" width={COLUMNS * CELL} height={ROWS * CELL} style={{ flexShrink: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, minHeight: 0, overflow: "hidden", justifyContent: "center", padding: "0 72px" }}>
        <div style={{ display: "block", lineClamp: 3, fontSize: size, fontWeight: 700, lineHeight: 1.12, letterSpacing: "-0.015em", textWrap: size === 56 ? "wrap" : "balance", wordBreak: "break-word" }}>{title}</div>
        <div style={{ display: "block", lineClamp: 2, marginTop: 18, color: "#4a5880", fontSize: 34, lineHeight: 1.35 }}>{text}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", flexShrink: 0, margin: "0 72px", padding: "20px 0 28px", borderTop: "2px solid #cdd8ea", fontSize: 30 }}>
        <svg width="60" height="60" viewBox="0 0 24 24" shapeRendering="crispEdges">
          {[...SINA_FACE, ...SINA_LAPTOP].map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}
        </svg>
        <span style={{ marginLeft: 18, fontWeight: 700 }}>{SITE_NAME}</span>
        <span style={{ marginLeft: 18, color: "#124f9f" }}>{new URL(SITE_URL).host}</span>
        {note && <span style={{ marginLeft: "auto", color: "#4a5880" }}>{note}</span>}
      </div>
    </div>,
    { ...SHARE_IMAGE_SIZE, fonts: [font(400), font(700)] },
  );
}
