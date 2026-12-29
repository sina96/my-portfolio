import type { Metadata } from "next";
import { SHARE_IMAGE_SIZE } from "./shareImage";
import { SITE_NAME, SITE_TAGLINE } from "./site";

interface SharedPage {
  title: string;
  description: string;
  path: string;
  type?: "website" | "profile";
}

/** Link preview tags for one page. A page's own `openGraph` replaces the root one, so the share image is listed again. */
export function shareTags({ title, description, path, type = "website" }: Readonly<SharedPage>): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type, url: path, title, description, siteName: SITE_NAME,
      images: [{ url: "/opengraph-image", ...SHARE_IMAGE_SIZE, type: "image/png", alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
