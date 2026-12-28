import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { rssResponse } from "@/lib/rss";
import { getAllBlogPosts, getBlogPost } from "../(site)/data/blogPosts";

export const dynamic = "force-static";

/** Blog posts only. Notes have their own feed. */
export function GET(): Response {
  return rssResponse({
    title: SITE_NAME, path: "", feedPath: "/feed.xml", description: SITE_DESCRIPTION,
    items: getAllBlogPosts().flatMap(({ slug }) => getBlogPost(slug) ?? [])
      .map(({ slug, title, date, excerpt, content }) => ({ title, date, path: `/blog/${slug}`, description: excerpt, html: content })),
  });
}
