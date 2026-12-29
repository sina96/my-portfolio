import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { rssResponse } from "@/lib/rss";
import { getAllBlogPosts } from "../(site)/data/blogPosts";
import { BLOG_TAGS } from "../(site)/data/blogTags";
import { renderMarkdown } from "../(site)/data/markdown";

export const dynamic = "force-static";

/** Blog posts only. Notes have their own feed. */
export function GET(): Response {
  return rssResponse({
    title: SITE_NAME, path: "", feedPath: "/feed.xml", description: SITE_DESCRIPTION,
    items: getAllBlogPosts().map(({ slug, title, date, excerpt, tags, markdown }) => ({
      title, date, categories: tags.map((tag) => BLOG_TAGS[tag]), path: `/blog/${slug}`, description: excerpt, html: renderMarkdown(markdown),
    })),
  });
}
