import type { BlogPost } from "@/app/(site)/types/blog";

/**
 * Every tag a post can have: the name in the address and in the post's frontmatter, then the label. Add a line to
 * add a tag, here and in the CMS config. Don't rename one that is in use, because its page would move.
 */
export const BLOG_TAGS = {
  ai: "AI",
  engineering: "Engineering",
  career: "Career",
  life: "Life",
  rants: "Rants",
} as const;

export type BlogTag = keyof typeof BLOG_TAGS;

const ALL_TAGS = Object.keys(BLOG_TAGS) as BlogTag[];

/** Reads `tags` from a post's frontmatter, in the order of `BLOG_TAGS`. Anything else is skipped with a warning; the post still shows. */
export function readTags(value: unknown, filename: string): BlogTag[] {
  if (value === undefined || value === null || value === "") return [];
  const names = (Array.isArray(value) ? value : [value]).flatMap((name: unknown) => {
    if (typeof name === "string") return name.trim().toLowerCase();
    console.warn(`[Blog] Ignored a tag in ${filename} that isn't text`);
    return [];
  });
  for (const name of names) {
    if (!(ALL_TAGS as string[]).includes(name)) console.warn(`[Blog] Unknown tag "${name}" in ${filename}. Known tags: ${ALL_TAGS.join(", ")}`);
  }
  return ALL_TAGS.filter((tag) => names.includes(tag));
}

/** The tags that have at least one of these posts. */
export function usedTags(posts: readonly BlogPost[]): BlogTag[] {
  return ALL_TAGS.filter((tag) => posts.some(({ tags }) => tags.includes(tag)));
}

export const tagPath = (tag: BlogTag) => `/blog/tags/${tag}`;
