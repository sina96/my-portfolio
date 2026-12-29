import { expect, test, vi } from "vitest";
import { parsePublicBlogPost } from "@/app/(site)/data/blogPosts";
import { isValidSlug, normalizeDateString, readDate } from "@/app/(site)/data/content";
import { expandShortcodes } from "@/app/(site)/data/markdown";
import { sanitizeHtml } from "@/app/(site)/utils/sanitizeHtml";
import { absolutizeUrls, escapeXml, xmlCdata } from "@/lib/xml";

test("normalizes dates and rejects impossible calendar dates", () => {
  expect(normalizeDateString("2026-02-30")).toBeUndefined();
  expect(normalizeDateString(" 2024-02-29 ")).toBe("2024-02-29");
  expect(readDate(new Date("2026-02-28T00:00:00Z"), "fixture.md", "Blog")).toBe("2026-02-28");
});

test("parses only public posts with valid dates and rejects traversal slugs", () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fixture = (date: string, hidden = false) => `---\ntitle: Title\ndate: ${date}\nexcerpt: Excerpt\nhidden: ${hidden}\n---\nBody`;
  try {
    expect(parsePublicBlogPost("visible", fixture("2026-02-28"))?.slug).toBe("visible");
    expect(parsePublicBlogPost("hidden", fixture("2026-02-28", true))).toBeUndefined();
    expect(parsePublicBlogPost("invalid", fixture("2026-02-30"))).toBeUndefined();
    expect(isValidSlug("../visible")).toBe(false);
    expect(parsePublicBlogPost("../visible", fixture("2026-02-28"))).toBeUndefined();
  } finally {
    warning.mockRestore();
  }
});

test.each(["\"true\"", "yes please", "1", "[true]"])("keeps a post with an unreadable hidden value off the site: %s", (hidden) => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    expect(parsePublicBlogPost("post", `---\ntitle: T\ndate: 2026-02-28\nexcerpt: E\nhidden: ${hidden}\n---\nBody`)).toBeUndefined();
    expect(warning).toHaveBeenCalledOnce();
  } finally {
    warning.mockRestore();
  }
});

test("does not expand shortcodes inside backtick or tilde fences", () => {
  for (const marker of ["`", "~"]) {
    const fence = marker.repeat(4);
    const literal = `${fence}md\n${marker.repeat(3)}\n{{divider}}\n${fence}`;
    expect(expandShortcodes(`${literal}\n{{divider}}`)).toBe(`${literal}\n<hr>`);
  }
});

test("strips scripts, event handlers and unsafe links", () => {
  expect(sanitizeHtml('<script>alert(1)</script><img src="/image.png" onerror="alert(1)"><a href="javascript:alert(1)">link</a>'))
    .toBe('<img src="/image.png" loading="lazy" decoding="async" /><a>link</a>');
});

test("limits image sources and classes while preserving Markdown styling", () => {
  const result = sanitizeHtml('<span class="hljs-keyword language-ts blog-spacer arbitrary">code</span><img src="http://example.com/a.png"><img src="//example.com/b.png"><img src="https://example.com/c.png" loading="eager">');
  expect(result).toContain('class="hljs-keyword language-ts blog-spacer"');
  expect(result).not.toMatch(/arbitrary|a\.png|b\.png|eager/);
  expect(result).toContain('src="https://example.com/c.png"');
});

test.each(["title: Rust: a story", "title: A\ntitle: B", "title: [open"])("skips a post whose frontmatter can't be read: %s", (title) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(parsePublicBlogPost("post", `---\n${title}\ndate: 2026-02-28\nexcerpt: E\n---\nBody`)).toBeUndefined();
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

test.each(["js", "javascript", "JS"])("skips a post with %s frontmatter and never runs it", (language) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(parsePublicBlogPost("post", `---${language}\n{ title: (globalThis.ranFromPost = "T"), date: "2026-02-28", excerpt: "E" }\n---\nBody`)).toBeUndefined();
  expect(globalThis).not.toHaveProperty("ranFromPost");
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

test("accepts a tilde in a filename, because the CMS keeps it from the title", () => {
  expect(parsePublicBlogPost("by-~50", "---\ntitle: T\ndate: 2026-02-28\nexcerpt: E\n---\nBody")?.slug).toBe("by-~50");
  for (const slug of ["~/x", "..", "a.b", "a b", ""]) expect(isValidSlug(slug)).toBe(false);
});

test("drops characters that XML does not allow, and nothing else", () => {
  const text = "a\u0000\u0001\u000b\u001f\ufffe\ud800b\tåäö 👋\n";
  expect(escapeXml(text)).toBe("ab\tåäö 👋\n");
  expect(xmlCdata(text)).toBe("<![CDATA[ab\tåäö 👋\n]]>");
});

test("escapes the five XML special characters for RSS", () => {
  expect(escapeXml(`<post title="A & B">It's here</post>`))
    .toBe("&lt;post title=&quot;A &amp; B&quot;&gt;It&apos;s here&lt;/post&gt;");
  expect(xmlCdata("before ]]> after")).toBe("<![CDATA[before ]]]]><![CDATA[> after]]>");
});

test("resolves relative RSS content URLs against the article and keeps absolute ones", () => {
  const html = '<img src="/images/blog/a.png"><a href="notes">n</a><a href="#top">t</a>'
    + '<a href="https://example.com/x">x</a><a href="mailto:a@b.se">m</a><img src="//cdn.example.com/b.png">';
  expect(absolutizeUrls(html, "https://sinabastani.dev/blog/post")).toBe(
    '<img src="https://sinabastani.dev/images/blog/a.png"><a href="https://sinabastani.dev/blog/notes">n</a>'
    + '<a href="https://sinabastani.dev/blog/post#top">t</a><a href="https://example.com/x">x</a>'
    + '<a href="mailto:a@b.se">m</a><img src="//cdn.example.com/b.png">');
});
