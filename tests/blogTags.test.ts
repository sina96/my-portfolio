import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parse as parseYaml } from "yaml";
import { parsePublicBlogPost } from "@/app/(site)/data/blogPosts";
import { BLOG_TAGS, readTags, tagPath, usedTags } from "@/app/(site)/data/blogTags";
import { buildRss } from "@/lib/rss";

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { warn = vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); warn.mockRestore(); });

const parse = (slug: string, tags: string) =>
  parsePublicBlogPost(slug, `---\ntitle: T\ndate: 2026-02-28\nexcerpt: E\n${tags}\n---\nBody`)?.post;

test("reads tags in a fixed order, without duplicates and whatever the case", () => {
  expect(readTags(["life", "AI", " ai "], "a.md")).toEqual(["ai", "life"]);
  expect(readTags("rants", "a.md")).toEqual(["rants"]);
  for (const none of [undefined, null, "", []]) expect(readTags(none, "a.md")).toEqual([]);
  expect(warn).not.toHaveBeenCalled();
});

test("skips an unknown tag with a warning and keeps the post", () => {
  expect(parse("a", "tags: [ai, constructor, books]")).toMatchObject({ title: "T", tags: ["ai"] });
  expect(warn).toHaveBeenCalledTimes(2);
  expect(parse("a", "")?.tags).toEqual([]);
});

test.each([
  ["an object with a broken toString", "tags: [{toString: invalid}, ai]"],
  ["numbers, dates, booleans, lists and nothing", "tags: [1, 2026-02-28, true, [life], null, ai]"],
])("ignores tags that aren't text: %s", (_name, tags) => {
  expect(parse("a", tags)?.tags).toEqual(["ai"]);
  expect(warn).toHaveBeenCalled();
});

test("ignores a tags value that isn't text or a list", () => {
  for (const tags of ["tags: {toString: invalid}", "tags: 5", "tags: true"]) expect(parse("a", tags)?.tags).toEqual([]);
  expect(warn).toHaveBeenCalledTimes(3);
});

test("lists only tags that a public post has", () => {
  expect(parse("a", "tags: [career]\nhidden: true")).toBeUndefined();
  expect(usedTags([parse("a", "tags: [rants]")!, parse("b", "tags: [ai, rants]")!])).toEqual(["ai", "rants"]);
  expect(usedTags([])).toEqual([]);
  expect(tagPath("ai")).toBe("/blog/tags/ai");
});

test("adds tags to the feed as categories, and nothing without them", () => {
  const xml = (categories?: string[]) => buildRss({ title: "T", path: "", feedPath: "/feed.xml", description: "D", items: [{ title: "P", path: "/blog/p", description: "E", html: "", date: "2026-02-28", categories }] });
  expect(xml(["AI", "A & B"])).toContain("      <category>AI</category>\n      <category>A &amp; B</category>\n      <dc:creator>");
  expect(xml()).not.toContain("category");
});

test("the CMS offers exactly the tags the site knows", async () => {
  vi.stubEnv("ADMIN_HOST", "");
  vi.stubEnv("ADMIN_USERNAME", "tester");
  vi.stubEnv("ADMIN_PASSWORD", "a-long-test-password-123");
  const { GET } = await import("@/app/admin/[[...path]]/route");
  const { NextRequest } = await import("next/server");
  const request = new NextRequest("http://localhost/admin/config.yml", {
    headers: { authorization: `Basic ${Buffer.from("tester:a-long-test-password-123").toString("base64")}` },
  });
  const config = parseYaml(await (await GET(request, { params: Promise.resolve({ path: ["config.yml"] }) })).text());
  const tags = config.collections.find(({ name }: { name: string }) => name === "blog").fields.find(({ name }: { name: string }) => name === "tags");
  expect(tags).toMatchObject({ multiple: true, required: false });
  expect(Object.fromEntries(tags.options.map(({ value, label }: { value: string; label: string }) => [value, label]))).toEqual(BLOG_TAGS);
});
