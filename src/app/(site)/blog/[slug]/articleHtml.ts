import type { ImageSize } from "./imageSize";

/**
 * Page-only additions to an article: keyboard access to scrolling blocks, links to full-size
 * images, and image dimensions so nothing jumps while they load.
 * Takes HTML that `sanitizeHtml()` already cleaned, so attribute values contain no raw angle brackets and
 * author content cannot supply these attributes itself. RSS keeps the plain HTML.
 */
export function decorateArticleHtml(sanitized: string, imageSize: (src: string) => ImageSize | undefined = () => undefined): string {
  let links = 0;
  return sanitized
    .replace(/<pre(?=[\s>])/g, '<pre tabindex="0" role="group" aria-label="Code"')
    .replaceAll('<div class="blog-table-scroll">', '<div class="blog-table-scroll" tabindex="0" role="group" aria-label="Table">')
    .replace(/<a(?=[\s>])|<\/a>|<img\s[^>]*>/g, (tag) => {
      if (tag === "<a") links += 1;
      else if (tag === "</a>") links -= 1;
      const src = tag.startsWith("<img") ? /\ssrc="([^"]+)"/.exec(tag)?.[1] : undefined;
      if (!src) return tag;
      const size = imageSize(src);
      const image = size ? tag.replace("<img", `<img width="${size.width}" height="${size.height}"`) : tag;
      if (links) return image;
      return `<a class="blog-shot" href="${src}" target="_blank" rel="noopener noreferrer">${image}<span>Open full-size image</span></a>`;
    });
}
