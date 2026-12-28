import fs from "node:fs";
import path from "node:path";

export interface ImageSize { width: number; height: number }

const IMAGES = path.join(process.cwd(), "public/images/blog");
const PNG_SIGNATURE = "89504e470d0a1a0a";

/** Pixel size from a PNG or JPEG header, or undefined for anything else. */
export function readImageSize(data: Buffer): ImageSize | undefined {
  if (data.length >= 24 && data.toString("hex", 0, 8) === PNG_SIGNATURE) {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return undefined;
  // Walk the JPEG segments to the frame header (SOF0-SOF15, except DHT, JPG and DAC).
  for (let at = 2; at + 9 <= data.length && data[at] === 0xff;) {
    const marker = data[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
    }
    at += 2 + data.readUInt16BE(at + 2);
  }
  return undefined;
}

/** Size of an uploaded blog image, so the page can reserve its space. External images have none. */
export function blogImageSize(src: string): ImageSize | undefined {
  const name = /^\/images\/blog\/([a-zA-Z0-9_-]+\.(?:png|jpe?g))$/i.exec(src)?.[1];
  if (!name) return undefined;
  try {
    return readImageSize(fs.readFileSync(path.join(IMAGES, name)));
  } catch {
    return undefined;
  }
}
