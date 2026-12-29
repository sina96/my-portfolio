import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parse as parseYaml } from "yaml";
import { noteFeedItem } from "@/app/(site)/notes/noteFeedItem";
import { isValidSlug, readMarkdownFolder, sortByDate } from "@/app/(site)/data/blogPosts";
import { notePath, parseNote } from "@/app/(site)/data/notes";
import { NOTE_LABELS } from "@/app/(site)/data/noteTypes";
import { buildRss } from "@/lib/rss";

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { warn = vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); warn.mockRestore(); });

const note = (fields: Record<string, string>, body = "Some text.") => {
  const data = { title: "Title", date: "2026-12-14", type: "learned", ...fields };
  return `---\n${Object.entries(data).map(([key, value]) => `${key}: ${value}`).join("\n")}\n---\n\n${body}\n`;
};
const feed = (items: Parameters<typeof buildRss>[0]["items"]) =>
  buildRss({ title: "Notes", path: "/notes", feedPath: "/notes/feed.xml", description: "D", items });

test("reads every type, with and without a link", () => {
  expect(parseNote("a", note({}))).toMatchObject({ slug: "a", title: "Title", date: "2026-12-14", type: "learned", url: undefined });
  expect(parseNote("a", note({ type: "thought" }))?.html).toContain("Some text.");
  expect(parseNote("a", note({ url: '""' }))).toBeDefined(); // what the CMS saves for an empty field
  expect(parseNote("a", note({ type: "read", url: "https://example.com/x" }, ""))).toMatchObject({ url: "https://example.com/x", html: "" });
  expect(parseNote("a", note({ type: "watch", url: "https://example.com/v" }, ""))?.type).toBe("watch");
  expect(parseNote("a", note({ type: "liked", url: "https://example.com/v" }, ""))?.type).toBe("liked");
  expect(parseNote("a", note({ type: "liked" }))?.type).toBe("liked");
  for (const type of ["tool", "wish"]) {
    expect(parseNote("a", note({ type, url: "https://example.com/t" }, ""))?.type).toBe(type);
    expect(parseNote("a", note({ type }))?.type).toBe(type);
  }
  expect(warn).not.toHaveBeenCalled();
});

test.each([
  ["impossible date", note({ date: "2026-02-30" })],
  ["missing title", note({ title: '""' })],
  ["unknown type", note({ type: "constructor" })],
  ["read without an address", note({ type: "read" })],
  ["watch without an address", note({ type: "watch" })],
  ["liked without anything", note({ type: "liked" }, "")],
  ["tool without anything", note({ type: "tool" }, "")],
  ["wish without anything", note({ type: "wish" }, "")],
  ["javascript address", note({ type: "read", url: "javascript:alert(1)" })],
  ["unsafe address on another type", note({ url: "ftp://example.com" })],
  ["empty text", note({}, "")],
  ["unreadable hidden value", note({ hidden: '"true"' })],
  ["broken frontmatter", "---\ntitle: [\n---\nText"],
])("skips a note with a mistake and says why: %s", (_name, markdown) => {
  expect(parseNote("a", markdown)).toBeUndefined();
  expect(warn).toHaveBeenCalledOnce();
});

test("leaves out hidden notes without a warning", () => {
  expect(parseNote("a", note({ hidden: "true" }))).toBeUndefined();
  expect(warn).not.toHaveBeenCalled();
});

test("sanitizes the text", () => {
  const html = parseNote("a", note({}, '<script>alert(1)</script><img src="/x.png" onerror="alert(1)">\n\n[x](javascript:alert(1)) `code`'))?.html;
  expect(html).toContain("<code>code</code>");
  expect(html).not.toMatch(/script|onerror/);
});

test("rejects unsafe slugs and treats a missing folder as empty", () => {
  expect(isValidSlug("2026-12-14-git-worktrees")).toBe(true);
  expect(isValidSlug("../secret")).toBe(false);
  expect(readMarkdownFolder("/does/not/exist", "Notes")).toEqual([]);
});

test("sorts newest first and same-day notes by slug", () => {
  const list = [["b", "2026-12-14"], ["old", "2025-01-01"], ["a", "2026-12-14"]].map(([slug, date]) => ({ slug, date }));
  expect(sortByDate(list).map(({ slug }) => slug)).toEqual(["a", "b", "old"]);
});

test("a new title changes neither the permalink nor the feed ID", () => {
  const ids = ["One", "Two"].map((title) => {
    const item = noteFeedItem(parseNote("2026-12-14-one", note({ title }))!);
    return feed([item]).match(/<guid[^>]*>([^<]+)</)?.[1];
  });
  expect(ids).toEqual(Array(2).fill("https://sinabastani.dev/notes#2026-12-14-one"));
  expect(notePath("x")).toBe("/notes#x");
});

test("escapes titles and addresses in the feed, and keeps the source", () => {
  const item = noteFeedItem(parseNote("a", note({ title: '"A & B <c>"', type: "read", url: "https://example.com/?a=1&b=2" }, "Text ]]> end"))!);
  const xml = feed([item]);
  expect(xml).toContain("<title>A &#x26; B &#x3C;c&gt;</title>");
  expect(xml).toContain('<a href="https://example.com/?a=1&amp;b=2">');
  expect(xml.match(/<!\[CDATA\[/g)?.length).toBe(xml.match(/\]\]>/g)?.length);
});

test("escapes special characters once in feed descriptions", () => {
  const item = noteFeedItem(parseNote("a", note({}, "Tom & Jerry's \"x\" `a < b` and `&lt;`"))!);
  expect(item.description).toBe(`Learned: Tom & Jerry's "x" a < b and &lt;`);
  expect(feed([item])).toContain("<description>Learned: Tom &#x26; Jerry&apos;s &quot;x&quot; a &#x3C; b and &#x26;lt;</description>");
});

test("an empty feed is still a complete feed", () => {
  const xml = feed([]);
  expect(xml).not.toContain("<item>");
  expect(xml).toMatch(/<lastBuildDate>.+GMT<\/lastBuildDate>/);
  expect(xml.endsWith("</rss>")).toBe(true);
});

async function readAdmin(file: string): Promise<string> {
  vi.stubEnv("ADMIN_HOST", "");
  vi.stubEnv("ADMIN_USERNAME", "tester");
  vi.stubEnv("ADMIN_PASSWORD", "a-long-test-password-123");
  const { GET } = await import("@/app/admin/[[...path]]/route");
  const { NextRequest } = await import("next/server");
  const request = new NextRequest(`http://localhost/admin/${file}`, {
    headers: { authorization: `Basic ${Buffer.from("tester:a-long-test-password-123").toString("base64")}` },
  });
  const response = await GET(request, { params: Promise.resolve({ path: [file] }) });
  expect(response.status).toBe(200);
  return response.text();
}

test("the feed text keeps words whole and blocks apart", () => {
  const text = (body: string) => noteFeedItem(parseNote("a", note({}, body))!).description;
  expect(text("Type**Script** is *fun*, see [this](https://example.com).")).toBe("Learned: TypeScript is fun, see this.");
  expect(text("One\n\nTwo<br>three\n\n- four\n- five")).toBe("Learned: One Two three four five");
});

test("the CMS offers exactly the types the site knows", async () => {
  const config = parseYaml(await readAdmin("config.yml"));
  const notes = config.collections.find(({ name }: { name: string }) => name === "notes");
  expect(notes).toMatchObject({ folder: "src/content/notes", slug: "{{year}}-{{month}}-{{day}}-{{slug}}" });
  const type = notes.fields.find(({ name }: { name: string }) => name === "type");
  expect(type.options).toEqual(Object.entries(NOTE_LABELS).map(([value, label]) => ({ label, value })));
  expect(Object.keys(NOTE_LABELS)).toContain(type.default);
});

test("the CMS refuses the same links as the site", async () => {
  const script = await readAdmin("editor-components.js");
  let save: (event: { entry: unknown }) => void = () => {};
  const window: { registerSveltiaEditorComponents?: (cms: object) => void } = {};
  new Function("window", script)(window);
  window.registerSveltiaEditorComponents!({ registerEventListener: ({ handler }: { handler: typeof save }) => { save = handler; }, registerEditorComponent: () => {} });
  const accepts = (type: string, url: string, body: string) => {
    const data: Record<string, string> = { type, url, body };
    const entry = { get: () => "notes", getIn: ([, name]: string[]) => data[name] };
    try { save({ entry }); return true; } catch { return false; }
  };
  for (const type of Object.keys(NOTE_LABELS)) {
    for (const url of ["", " ", "https://example.com/x", " http://example.com ", "https://", "https://exa mple.com", "https://[", "ftp://example.com", "javascript:alert(1)"]) {
      for (const body of ["", "Some text."]) {
        expect(accepts(type, url, body), `${type} "${url}" "${body}"`).toBe(Boolean(parseNote("a", note({ type, url: JSON.stringify(url) }, body))));
      }
    }
  }
});
