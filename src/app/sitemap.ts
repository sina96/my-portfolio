import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getAllBlogPosts } from "./(site)/data/blogPosts";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/", "/blog", "/notes", "/about", "/contact", "/system"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...getAllBlogPosts().map(({ slug, date }) => ({
      url: `${SITE_URL}/blog/${slug}`,
      lastModified: date,
    })),
  ];
}
