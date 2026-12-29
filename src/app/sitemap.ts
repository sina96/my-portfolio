import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getAllBlogPosts } from "./(site)/data/blogPosts";
import { tagPath, usedTags } from "./(site)/data/blogTags";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts();
  return [
    ...["/", "/blog", "/notes", "/cv", "/contact", "/pgp", "/system"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...usedTags(posts).map((tag) => ({ url: `${SITE_URL}${tagPath(tag)}` })),
    ...posts.map(({ slug, date }) => ({
      url: `${SITE_URL}/blog/${slug}`,
      lastModified: date,
    })),
  ];
}
