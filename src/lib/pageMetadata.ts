import type { Metadata } from "next";
import { SITE_NAME, SITE_TAGLINE, siteAlternates } from "./site";

/** The link preview picture. Kept apart from `shareImage.tsx`, so pages don't load the code that draws it. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };
export const SHARE_IMAGE_ALT = `${SITE_NAME} — ${SITE_TAGLINE}`;

interface PageMetadataOptions {
  /** Without the site name. Leave it out on the homepage, which has only the site name. */
  title?: string;
  description: string;
  path: string;
  type?: "website" | "profile";
}

/** Title, description, canonical and link preview tags for one page. Posts have their own, with their own picture. */
export function pageMetadata({ title, description, path, type = "website" }: Readonly<PageMetadataOptions>): Metadata {
  const shareTitle = title ? `${title} - ${SITE_NAME}` : SITE_NAME;
  return {
    title: title ?? { absolute: SITE_NAME },
    description,
    alternates: siteAlternates(path),
    // This replaces the root `openGraph`, so the share image is listed again.
    openGraph: {
      type, url: path, title: shareTitle, description, siteName: SITE_NAME,
      images: [{ url: "/opengraph-image", ...SHARE_IMAGE_SIZE, type: "image/png", alt: SHARE_IMAGE_ALT }],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description },
  };
}
