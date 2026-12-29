import path from "path";
import type { BlogPost } from "../types/blog";
import { readTags } from "./blogTags";
import { isValidSlug, readDate, readFrontmatter, readMarkdownFolder, sortByDate } from "./content";

const postsDirectory = path.join(process.cwd(), "src/content/blog");

/** Read one post. Hidden posts and posts with mistakes are left out, with a warning for mistakes. */
export function parsePublicBlogPost(slug: string, markdown: string): BlogPost | undefined {
  if (!isValidSlug(slug)) return undefined;
  const filename = `${slug}.md`;
  const skip = (problem: string) => {
    console.warn(`[Blog] Invalid frontmatter in ${filename}: ${problem}`);
    return undefined;
  };

  const parsed = readFrontmatter(markdown, filename, "Blog");
  if (!parsed) return undefined;
  const { data, content } = parsed;

  const { title, excerpt } = data;
  if (typeof title !== "string" || !title.trim()) return skip('missing or empty "title"');
  if (typeof excerpt !== "string" || !excerpt.trim()) return skip('missing or empty "excerpt"');
  const date = readDate(data.date, filename, "Blog");
  if (!date) return undefined;

  return { slug, title: title.trim(), date, excerpt: excerpt.trim(), tags: readTags(data.tags, filename), markdown: content };
}

/** All published posts, newest first. The pages, the feed and the sitemap read this same list. */
export function getAllBlogPosts(): BlogPost[] {
  return sortByDate(readMarkdownFolder(postsDirectory, "Blog").flatMap(({ slug, markdown }) => parsePublicBlogPost(slug, markdown) ?? []));
}

/** Group published posts by their ISO year, with the newest years and posts first. */
export function groupBlogYears(posts: readonly BlogPost[]): { year: string; posts: BlogPost[] }[] {
  const groups = Map.groupBy(sortByDate(posts), ({ date }) => date.slice(0, 4));
  return [...groups].map(([year, entries]) => ({ year, posts: entries }));
}

/** The posts published just before and after `slug` in a newest-first list. */
export function getBlogNeighbours(posts: readonly BlogPost[], slug: string): { older?: BlogPost; newer?: BlogPost } {
  const index = posts.findIndex((post) => post.slug === slug);
  return index < 0 ? {} : { older: posts[index + 1], newer: posts[index - 1] };
}
