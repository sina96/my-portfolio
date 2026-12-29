import { readFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import sanitize from "sanitize-html";
import { SITE_NAME } from "@/lib/site";

export interface CVLink {
  label: string;
  href: string;
  kind: "email" | "github" | "site";
}

export interface CVData {
  header: { name: string; role: string; links: CVLink[] };
  copyMarkdown: string;
}

const CV_PATH = join(process.cwd(), "src/content/cv/sina-cv.md");
// Between two digits of a phone number: spaces, dots, bullets, dashes, parentheses, Markdown emphasis, a backslash or an
// HTML tag. Never a line break.
const GAP = String.raw`(?:[\t\p{Zs}\u200b.·•()\u2010-\u2015\u2043\u2212*_\\-]|<[^<>\n]{0,80}>){0,5}`;
const PHONE = new RegExp([
  String.raw`(?:(?<!\p{L})(?:phone|telephone|mobile|tel)\b[ \t]*[:.]?[ \t]*)?\(?(?:`,
  // International: "+46 (0)70 123 45 67". "0046 …" starts with a zero, so the national form covers it.
  String.raw`\+\d(?:${GAP}\d){7,16}`,
  // National: "070-012 82 99", "(070) 123 45 67", "(0)70 …", "070/123 45 67". A slash before a year is a date.
  String.raw`|(?<![\p{L}\d/])(?:0\d|0\)${GAP}\d)(?:\d{0,2}\/(?!(?:19|20)\d{2}(?!\d))\d)?(?:${GAP}\d){6,15}(?!\/(?:19|20)\d{2}(?!\d))`,
  // Swedish mobile number without the "+": "46 70 123 45 67".
  String.raw`|(?<![\p{L}\d])46${GAP}7(?:${GAP}\d){8}`,
  // Any other long unbroken number.
  String.raw`|(?<![\p{L}\d])\d{9,15}`,
  String.raw`)(?!\d)\)?`,
].join(""), "giu");
const PHONE_HEADER = /(?:tel:|(?:phone|telephone|mobile)\b|(?:\d[\s().+-]*){7,})/i;

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: "\u00a0", ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", middot: "·", bull: "•", ndash: "–", mdash: "—",
  minus: "\u2212", hyphen: "\u2010", plus: "+", period: ".", lpar: "(", rpar: ")",
};

/** Decodes only the entities a phone number can be written with, so other escaped text keeps its meaning. */
function decodePhoneEntities(value: string): string {
  return value.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (entity, decimal?: string, hex?: string, name?: string) => {
    if (name) return NAMED_ENTITIES[name] ?? entity;
    const code = decimal ? Number(decimal) : Number.parseInt(hex!, 16);
    const character = code <= 0x10ffff ? String.fromCodePoint(code) : "";
    return /^[\d+().·•\p{Zs}\u200b\u2010-\u2015\u2043\u2212-]$/u.test(character) ? character : entity;
  });
}

/** Removes phone numbers, but keeps tags and a parenthesis that belong to the text around the number. */
function removePhones(value: string): string {
  return decodePhoneEntities(value).replace(PHONE, (match) => {
    const text = match.replace(/<[^<>]*>/g, "");
    const balance = text.split("(").length - text.split(")").length;
    return `${(match.match(/<[^<>]*>/g) ?? []).join("")}${balance > 0 ? "(" : balance < 0 ? ")" : ""}`;
  });
}

function hasPhone(value: string): boolean {
  const decoded = decodePhoneEntities(value);
  return PHONE_HEADER.test(decoded) || removePhones(decoded) !== decoded;
}

function cleanText(value: string): string {
  return sanitize(value, { allowedTags: [], allowedAttributes: {} }).replace(/&amp;/g, "&").trim();
}

function parseHeader(data: Record<string, unknown>): CVData["header"] {
  const name = typeof data.name === "string" && cleanText(data.name) ? cleanText(data.name) : SITE_NAME;
  const links: CVLink[] = [];
  let role = "";
  if (!Array.isArray(data.header) || typeof data.name !== "string") {
    console.warn("[CV] Missing or invalid résumé header; using the fallback name and available details.");
  }
  for (const item of Array.isArray(data.header) ? data.header : []) {
    if (!item || typeof item.text !== "string") continue;
    const label = cleanText(item.text);
    const href = typeof item.link === "string" ? item.link.trim() : "";
    if (!label || hasPhone(`${item.text} ${href}`) || hasPhone(label)) continue;
    if (!href) {
      if (!role) role = label;
      continue;
    }
    let url: URL;
    try {
      if (/\s|[<>]/.test(href)) throw new Error("Invalid URL");
      url = new URL(href);
    } catch {
      console.warn("[CV] Ignoring an invalid header link.");
      continue;
    }
    if (url.protocol === "mailto:" && /^[^@]+@[^@]+$/.test(url.pathname) && !url.search && !url.hash) {
      links.push({ label, href, kind: "email" });
    } else if (url.protocol === "https:" && !url.username && !url.password) {
      links.push({ label, href, kind: url.hostname === "github.com" ? "github" : "site" });
    }
  }
  return { name, role, links };
}

function emptyCV(): CVData {
  return { header: { name: SITE_NAME, role: "", links: [] }, copyMarkdown: `# ${SITE_NAME}` };
}

/** Parses the public résumé without carrying phone details into the page or the public Markdown. */
export function parseCV(source: string): CVData {
  try {
    const { data, content } = matter(source);
    const header = parseHeader(data);
    const body = removePhones(content.replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\[[^\]\n]*\]\(tel:[^\n)]*\)/gi, "")
      .replace(/^.*(?:href\s*=\s*["']tel:|data-icon\s*=\s*["'][^"']*phone).*$/gim, "")).trim();
    const copyHeader = [
      `# ${header.name}`,
      header.role,
      header.links.map(({ label, href }) => `- [${label.replace(/[\[\]\\]/g, "\\$&")}](<${href}>)`).join("\n"),
    ].filter(Boolean).join("\n\n");
    return { header, copyMarkdown: [copyHeader, body].filter(Boolean).join("\n\n") };
  } catch {
    console.warn("[CV] Unable to parse the résumé; using the fallback.");
    return emptyCV();
  }
}

/** Loads the structured résumé from the canonical Markdown file. */
export function getCVContent(): CVData {
  try {
    return parseCV(readFileSync(CV_PATH, "utf8"));
  } catch {
    console.warn("[CV] Unable to read the résumé; using the fallback.");
    return emptyCV();
  }
}
