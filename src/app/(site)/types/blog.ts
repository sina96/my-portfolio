import type { BlogTag } from "@/app/(site)/data/blogTags";

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tags: BlogTag[];
  /** The text as written. Show it with `renderMarkdown()`, which also sanitizes it. */
  markdown: string;
}
