import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";

/** The name in front of a warning, so the build log says which folder to look in. */
type Collection = "Blog" | "Notes";

/** Replaces gray-matter's own engine, which runs the frontmatter of a file that starts with `---js` as code. */
export function refuseJavaScript(): never {
  throw new Error("JavaScript frontmatter is not allowed");
}

// Keep YAML dates as strings so invalid calendar days aren't silently rolled over.
const matterOptions = { engines: { yaml: (input: string) => parseYaml(input) ?? {}, javascript: refuseJavaScript } };

/** Letters, digits, hyphens and underscores, and the "~" that the CMS keeps from a title. Never a path. */
export function isValidSlug(slug: string): boolean {
  return /^[a-zA-Z0-9_~-]+$/.test(slug);
}

/** The Markdown files in a content folder whose names are safe slugs. */
export function readMarkdownFolder(directory: string, collection: Collection): { slug: string; markdown: string }[] {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory).filter((file) => file.endsWith(".md")).flatMap((file) => {
    const slug = file.slice(0, -3);
    if (isValidSlug(slug)) return { slug, markdown: fs.readFileSync(path.join(directory, file), "utf8") };
    console.warn(`[${collection}] Invalid filename "${file}": only letters, numbers, hyphens, and underscores allowed`);
    return [];
  });
}

/** Whether `hidden` in the frontmatter keeps an entry off the site. A value we can't read counts as hidden. */
function isHidden(hidden: unknown, filename: string, collection: Collection): boolean {
  if (hidden === undefined || hidden === null || hidden === false) return false;
  if (hidden !== true) console.warn(`[${collection}] Invalid frontmatter in ${filename}: "hidden" must be true or false, so it stays hidden`);
  return true;
}

/** Split a file into frontmatter and text. Leaves out hidden entries, and with a warning those that can't be read. */
export function readFrontmatter(markdown: string, filename: string, collection: Collection) {
  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(markdown, matterOptions);
  } catch {
    console.warn(`[${collection}] Skipped ${filename}: the frontmatter can't be read`);
    return undefined;
  }
  return isHidden(parsed.data.hidden, filename, collection) ? undefined : parsed;
}

/** Trims a date and checks that it is a real day, written as YYYY-MM-DD. */
export function normalizeDateString(value: string): string | undefined {
  const date = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  const parsed = new Date(`${date}T00:00:00Z`);
  // An impossible day is either invalid or rolls over into the next month.
  return !isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : undefined;
}

/** Read a frontmatter date as YYYY-MM-DD, or warn and return undefined. */
export function readDate(date: unknown, filename: string, collection: Collection): string | undefined {
  const warn = (problem: string) => console.warn(`[${collection}] Invalid frontmatter in ${filename}: ${problem}`);

  // Only a YAML date with an explicit `!!timestamp` tag arrives as a Date; an impossible one has a NaN timestamp.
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

/** Newest first. Entries from the same day sort by slug, so their order never depends on the file system. */
export function sortByDate<T extends { slug: string; date: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}
