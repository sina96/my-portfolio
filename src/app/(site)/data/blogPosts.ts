import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";
import hljs from "highlight.js/lib/common";
import { marked } from "marked";
import type { BlogPost } from "../types/blog";
import { readTags } from "./blogTags";
import { sanitizeHtml } from "../utils/sanitizeHtml";

const postsDirectory = path.join(process.cwd(), "src/content/blog");

const blogMarkdownRenderer = new marked.Renderer();
// Keep YAML dates as strings so invalid calendar days aren't silently rolled over.
const matterOptions = { engines: { yaml: (input: string) => parseYaml(input) ?? {} } };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCodeLanguage(language: string | undefined): string | undefined {
  const normalized = language?.trim().split(/\s+/)[0].toLowerCase();

  if (!normalized || !/^[a-z0-9_+-]+$/.test(normalized)) {
    return undefined;
  }

  return normalized;
}

export function normalizeDateString(date: string): string | undefined {
  const trimmedDate = date.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedDate);

  if (!match) {
    return undefined;
  }

  const [, year, month, day] = match;
  const parsedDate = new Date(`${trimmedDate}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getUTCFullYear() !== Number(year) ||
    parsedDate.getUTCMonth() + 1 !== Number(month) ||
    parsedDate.getUTCDate() !== Number(day)
  ) {
    return undefined;
  }

  return trimmedDate;
}

function highlightCode(code: string, language: string | undefined): { html: string; language?: string } {
  const normalizedLanguage = normalizeCodeLanguage(language);

  if (normalizedLanguage && hljs.getLanguage(normalizedLanguage)) {
    const result = hljs.highlight(code, {
      language: normalizedLanguage,
      ignoreIllegals: true,
    });

    return { html: result.value, language: normalizedLanguage };
  }

  return { html: escapeHtml(code) };
}

blogMarkdownRenderer.code = ({ text, lang }) => {
  const highlighted = highlightCode(text, lang);
  const languageClass = highlighted.language ? ` language-${highlighted.language}` : "";

  return `<pre><code class="hljs${languageClass}">${highlighted.html}</code></pre>`;
};

/** Expands CMS shortcodes outside Markdown fenced code blocks. */
export function expandBlogAuthoringShortcodes(content: string): string {
  let fence = "";

  return content
    .split(/\r?\n/)
    .map((line) => {
      if (fence) {
        const closingFence = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)?.[1];
        if (closingFence?.[0] === fence[0] && closingFence.length >= fence.length) fence = "";
        return line;
      }

      const openingFence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (openingFence && (openingFence[1][0] === "~" || !openingFence[2].includes("`"))) {
        fence = openingFence[1];
        return line;
      }

      if (/^\s*\{\{divider\}\}\s*$/.test(line)) {
        return "<hr>";
      }

      if (/^\s*\{\{spacer\}\}\s*$/.test(line)) {
        return '<div class="blog-spacer"></div>';
      }

      if (/^\s*\{\{spacer-lg\}\}\s*$/.test(line)) {
        return '<div class="blog-spacer blog-spacer-lg"></div>';
      }

      return line;
    })
    .join("\n");
}

function wrapBlogTables(html: string): string {
  return html.replace(/<table>/g, '<div class="blog-table-scroll"><table>').replace(/<\/table>/g, "</table></div>");
}

/**
 * Converts blog Markdown to sanitized HTML.
 */
export function renderBlogMarkdown(content: string): string {
  const htmlContent = marked(expandBlogAuthoringShortcodes(content), {
    async: false,
    breaks: true,
    gfm: true,
    renderer: blogMarkdownRenderer,
  });

  return sanitizeHtml(wrapBlogTables(htmlContent));
}

// Validate frontmatter data
interface FrontmatterData {
  title?: unknown;
  date?: unknown;
  excerpt?: unknown;
  hidden?: unknown;
}

/** Whether `hidden` in the frontmatter keeps an entry off the site. A value we can't read counts as hidden. */
export function isHidden(hidden: unknown, filename: string, collection = "Blog"): boolean {
  if (hidden === undefined || hidden === null || hidden === false) {
    return false;
  }

  if (hidden === true) {
    return true;
  }

  console.warn(`[${collection}] Invalid frontmatter in ${filename}: "hidden" must be true or false, so it stays hidden`);
  return true;
}

/** Split Markdown into frontmatter and text. Throws when the frontmatter isn't valid YAML. */
export function parseMarkdown(markdown: string) {
  return matter(markdown, matterOptions);
}

// Validate slug to prevent path traversal and ensure consistency
export function isValidSlug(slug: string): boolean {
  // Letters, digits, hyphens and underscores, and the "~" that the CMS keeps from a title.
  // Reject any path separators or traversal patterns
  return /^[a-zA-Z0-9_~-]+$/.test(slug);
}

/** Read a frontmatter date as YYYY-MM-DD, or warn and return undefined. */
export function readDate(date: unknown, filename: string, collection = "Blog"): string | undefined {
  const warn = (problem: string) => console.warn(`[${collection}] Invalid frontmatter in ${filename}: ${problem}`);

  // Unquoted YAML dates can arrive as Date objects; an impossible one has a NaN timestamp.
  if (date instanceof Date) {
    if (!isNaN(date.getTime())) return date.toISOString().split("T")[0];
    warn('invalid "date" value');
  } else if (typeof date === "string") {
    const normalizedDate = normalizeDateString(date);
    if (normalizedDate) return normalizedDate;
    warn('"date" must use valid YYYY-MM-DD format');
  } else if (date === undefined || date === null) {
    warn('missing "date" field');
  } else {
    warn('"date" must be a string or Date');
  }
  return undefined;
}

export function isValidFrontmatter(
  data: FrontmatterData,
  filename: string
): { valid: true; title: string; date: string; excerpt: string } | { valid: false } {
  const { title, date, excerpt } = data;

  // Validate title is a non-empty string
  if (typeof title !== "string" || title.trim() === "") {
    console.warn(`[Blog] Invalid frontmatter in ${filename}: missing or empty "title"`);
    return { valid: false };
  }

  // Validate excerpt is a non-empty string
  if (typeof excerpt !== "string" || excerpt.trim() === "") {
    console.warn(`[Blog] Invalid frontmatter in ${filename}: missing or empty "excerpt"`);
    return { valid: false };
  }

  const dateStr = readDate(date, filename);
  if (!dateStr) return { valid: false };

  return {
    valid: true,
    title: title.trim(),
    date: dateStr,
    excerpt: excerpt.trim(),
  };
}

/** Read metadata from published Markdown, without filesystem access. */
export function parsePublicBlogPost(slug: string, markdown: string) {
  if (!isValidSlug(slug)) return undefined;
  const filename = `${slug}.md`;
  let parsed: ReturnType<typeof parseMarkdown>;
  try {
    parsed = parseMarkdown(markdown);
  } catch {
    console.warn(`[Blog] Skipped ${filename}: the frontmatter can't be read`);
    return undefined;
  }
  const { data, content } = parsed;
  if (isHidden(data.hidden, filename)) return undefined;
  const validation = isValidFrontmatter(data, filename);
  if (!validation.valid) return undefined;
  const { title, date, excerpt } = validation;
  return { post: { slug, title, date, excerpt, tags: readTags(data.tags, filename) }, content };
}

/** Newest first. Entries from the same day sort by slug, so their order never depends on the file system. */
export function sortByDate<T extends { slug: string; date: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

export function sortBlogPosts(posts: readonly BlogPost[]): BlogPost[] {
  return sortByDate(posts);
}

/** Group published posts by their ISO year, with the newest years and posts first. */
export function groupBlogYears(posts: readonly BlogPost[]): { year: string; posts: BlogPost[] }[] {
  const groups = new Map<string, BlogPost[]>();
  for (const post of sortBlogPosts(posts)) {
    const year = post.date.slice(0, 4);
    const entries = groups.get(year) ?? [];
    entries.push(post);
    groups.set(year, entries);
  }
  return [...groups].map(([year, entries]) => ({ year, posts: entries }));
}

/** The posts published just before and after `slug` in a newest-first list. */
export function getBlogNeighbours(posts: readonly BlogPost[], slug: string): { older?: BlogPost; newer?: BlogPost } {
  const index = posts.findIndex((post) => post.slug === slug);
  return index < 0 ? {} : { older: posts[index + 1], newer: posts[index - 1] };
}

/** The Markdown files in a content folder whose names are safe slugs. */
export function readMarkdownFolder(directory: string, collection = "Blog"): { slug: string; markdown: string }[] {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory).filter((file) => file.endsWith(".md")).flatMap((file) => {
    const slug = file.slice(0, -3);
    if (isValidSlug(slug)) return { slug, markdown: fs.readFileSync(path.join(directory, file), "utf8") };
    console.warn(`[${collection}] Invalid filename "${file}": only letters, numbers, hyphens, and underscores allowed`);
    return [];
  });
}

/** List public posts from the repository's blog directory. */
export function getAllBlogPosts(): BlogPost[] {
  return sortBlogPosts(readMarkdownFolder(postsDirectory).flatMap(({ slug, markdown }) => parsePublicBlogPost(slug, markdown)?.post ?? []));
}

/** Get one published post by slug from the fixed blog directory. */
export function getBlogPost(slug: string): (BlogPost & { content: string }) | undefined {
  if (!isValidSlug(slug)) return undefined;
  const fullPath = path.join(postsDirectory, `${slug}.md`);
  if (!fs.existsSync(fullPath)) return undefined;
  const parsed = parsePublicBlogPost(slug, fs.readFileSync(fullPath, "utf8"));
  return parsed && { ...parsed.post, content: renderBlogMarkdown(parsed.content) };
}
