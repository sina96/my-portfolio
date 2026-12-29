import { getPublicCVMarkdown } from "../(site)/data/cv";

export const dynamic = "force-static";

/** The CV as Markdown, without private comments or phone numbers. */
export function GET(): Response {
  return new Response(getPublicCVMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
