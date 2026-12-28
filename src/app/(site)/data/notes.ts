import path from "path";
import type { Note, NoteType } from "../types/note";
import { isHidden, parseMarkdown, readDate, readMarkdownFolder, renderBlogMarkdown, sortByDate } from "./blogPosts";

const notesDirectory = path.join(process.cwd(), "src/content/notes");

/** What visitors see for each type. */
export const NOTE_LABELS: Readonly<Record<NoteType, string>> = {
  read: "Read",
  watch: "Watch",
  learned: "Learned",
  liked: "Liked",
  thought: "Thought",
  tool: "Tool",
  wish: "Wishlist",
};

function isNoteType(value: unknown): value is NoteType {
  return typeof value === "string" && Object.hasOwn(NOTE_LABELS, value);
}

function readHttpUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Read one note. Hidden notes and notes with mistakes are left out, with a warning for mistakes. */
export function parseNote(slug: string, markdown: string): Note | undefined {
  const filename = `${slug}.md`;
  const skip = (reason: string) => {
    console.warn(`[Notes] Skipped ${filename}: ${reason}`);
    return undefined;
  };

  let parsed: ReturnType<typeof parseMarkdown>;
  try {
    parsed = parseMarkdown(markdown);
  } catch {
    return skip("the frontmatter can't be read");
  }
  const { data, content } = parsed;
  if (isHidden(data.hidden, filename, "Notes")) return undefined;

  const { title, type } = data;
  if (typeof title !== "string" || !title.trim()) return skip('missing or empty "title"');
  const date = readDate(data.date, filename, "Notes");
  if (!date) return undefined;
  if (!isNoteType(type)) return skip(`"type" must be one of ${Object.keys(NOTE_LABELS).join(", ")}`);

  // The CMS saves an empty string when the field is left blank.
  const hasUrl = data.url !== undefined && data.url !== null && data.url !== "";
  const url = readHttpUrl(data.url);
  if (hasUrl && !url) return skip('"url" must be an http(s) address');
  const hasText = Boolean(content.trim());
  if ((type === "read" || type === "watch") && !url) return skip(`"${type}" needs a "url"`);
  if ((type === "learned" || type === "thought") && !hasText) return skip(`"${type}" needs text`);
  if (!url && !hasText) return skip(`"${type}" needs a "url" or text`);

  return { slug, title: title.trim(), date, type, url, html: hasText ? renderBlogMarkdown(content) : "" };
}

/** All published notes, newest first. The page, the homepage and the feed read this same list. */
export function getAllNotes(): Note[] {
  return sortByDate(readMarkdownFolder(notesDirectory, "Notes").flatMap(({ slug, markdown }) => parseNote(slug, markdown) ?? []));
}

/** The permanent path of a note. It comes from the filename, so a new title never changes it. */
export function notePath(slug: string): string {
  return `/notes#${slug}`;
}
