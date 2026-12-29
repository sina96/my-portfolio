import { SHARE_IMAGE_ALT, SHARE_IMAGE_SIZE } from "@/lib/pageMetadata";
import { shareImage } from "@/lib/shareImage";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = SHARE_IMAGE_ALT;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return shareImage({ title: SITE_NAME, text: SITE_TAGLINE });
}
