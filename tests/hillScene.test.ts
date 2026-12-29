import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { themeFrameAt } from "@/lib/theme";
import { pickClouds } from "@/app/(site)/components/hillStripCanvas";
import { fadesOut, generateHills, generateMoon, generateSky, generateStars, generateSun, getTwilightFrame } from "@/app/(site)/utils/hillScene";
import type { Raster } from "@/app/(site)/utils/hillScene";

const alphaAt = ({ width, pixels }: Raster, x: number, y: number) => pixels[(y * width + x) * 4 + 3];

test.each([["sun", generateSun, 95], ["moon", generateMoon, 40]] as const)("the %s has a solid core and a transparent, dithered edge", (_, generate, glow) => {
  const body = generate();
  expect(alphaAt(body, 12, 12)).toBe(255);
  expect(alphaAt(body, 0, 0)).toBe(0);
  expect(body.pixels.some((alpha, index) => index % 4 === 3 && alpha === glow)).toBe(true);
});

test("twilight progresses through ten discrete frames with matching endpoint palettes", () => {
  const frames = Array.from({ length: 10 }, (_, index) => getTwilightFrame(index));
  expect(frames[0]).toMatchObject({ night: 0, stars: 0, sun: 0, moon: 1, tintOpacity: 0 });
  expect(frames[9]).toMatchObject({ night: 1, stars: 1, sun: 1, moon: 0, tintOpacity: 0 });
  expect(new Set(frames.map(({ tint }) => tint)).size).toBe(10);
  expect(frames.every(({ stars }, i) => i === 0 || stars >= frames[i - 1].stars)).toBe(true);
});

test("reversing a switch starts on the current frame and returns to the source palette", () => {
  const dusk = { target: "dark" as const, started: 100, from: 0, to: 9 };
  const now = 750;
  const frame = themeFrameAt(dusk, now);
  expect(frame).toBe(4);
  const dawn = { target: "light" as const, started: now, from: frame, to: 0 };
  expect(themeFrameAt(dawn, now)).toBe(frame);
  expect(themeFrameAt(dawn, now + 150)).toBe(frame - 1);
  expect(themeFrameAt(dawn, now + 1000)).toBe(0);
});

/** The homepage strip on a 1440px and a 375px wide screen, and the strip in the link previews. */
const DESKTOP = { width: 480, height: 48, top: 50, sceneHeight: 130 };
const PHONE = { width: 125, height: 32, top: 33, sceneHeight: 86 };
const PREVIEW = { width: 200, height: 34, top: 36, sceneHeight: 92 };

// Everything is seeded, so the pictures never change by accident. Update these when you change them on purpose.
test.each([
  ["day", "desktop", DESKTOP, "24cdc149e280dbe1"],
  ["night", "desktop", DESKTOP, "4f77e68503b174b1"],
  ["day", "phone", PHONE, "ca4dde288914b7c4"],
  ["night", "phone", PHONE, "fb88fe423cdaa4c6"],
  ["day", "link preview", PREVIEW, "df7c40ed92788190"],
] as const)("the %s hills for a %s are the same as ever", (palette, _, crop, expected) => {
  const hash = createHash("sha256");
  const { land, crest, clouds, glints } = generateHills(palette, crop);
  for (const { pixels } of [land, ...clouds, generateSky(palette, crop.width, crop.height), generateSun(), generateMoon()]) hash.update(pixels);
  hash.update(JSON.stringify([crest, glints, generateStars(crest, crop.top, 90)]));
  expect(hash.digest("hex").slice(0, 16)).toBe(expected);
});

test.each([DESKTOP, PHONE, PREVIEW])("the crest separates transparent sky from solid land in a $width × $height strip", (crop) => {
  const { land, crest } = generateHills("day", crop);
  crest.forEach((row, x) => {
    expect(row).toBeGreaterThan(0);
    expect(row).toBeLessThan(crop.height);
    for (let y = 0; y < crop.height; y += 1) expect(alphaAt(land, x, y)).toBe(y >= row ? 255 : 0);
  });
});

test.each([[DESKTOP, 391], [PHONE, 93]] as const)("stars in a $width × $height strip are apart, above the hills and clear of the moon", (crop, moonX) => {
  const { crest } = generateHills("night", crop);
  const stars = generateStars(crest, crop.top, moonX);
  expect(stars.length).toBeGreaterThan(2);
  expect(stars.filter(({ twinkles }) => twinkles)).toHaveLength(Math.round(stars.length * .18));
  stars.forEach(({ x, y }, i) => {
    expect(y + 2).toBeLessThan(Math.min(...crest.slice(x - 1, x + 2)));
    expect(x + 1 < moonX || x > moonX + 25 || y < 1 || y > 27).toBe(true);
    for (const other of stars.slice(0, i)) expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThanOrEqual(6);
  });
});

test("only the lower half of a strip dithers away, more with every few rows", () => {
  const gone = Array.from({ length: PREVIEW.height }, (_, y) => [0, 1, 2, 3].filter((x) => fadesOut(x, y, PREVIEW)).length);
  expect(gone.slice(0, 17).every((count) => count === 0)).toBe(true);
  expect(gone.at(-1)).toBeGreaterThanOrEqual(3);
});

test("a day strip always has a cloud, and clouds that fit are used as before", () => {
  const cloud = (height: number) => ({ width: 20, height, pixels: new Uint8ClampedArray(20 * height * 4) });
  const [low, middle, tall] = [cloud(9), cloud(12), cloud(15)];
  expect(pickClouds([tall, low, middle], 18, "light")).toEqual([low]);
  expect(pickClouds([tall, low, middle], 18, "dark")).toEqual([]);
  expect(pickClouds([tall, low, middle], 32, "light")).toEqual([low, middle]);
});
