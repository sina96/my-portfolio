import { expect, test } from "vitest";
import { decorateArticleHtml } from "@/app/(site)/blog/[slug]/articleHtml";
import { blogImageSize, readImageSize } from "@/app/(site)/blog/[slug]/imageSize";
import { navCurrent } from "@/app/(site)/siteNav";
import { getBlogNeighbours, groupBlogYears } from "@/app/(site)/data/blogPosts";
import { sortByDate } from "@/app/(site)/data/content";
import { renderMarkdown } from "@/app/(site)/data/markdown";

const post = (slug: string, date: string) => ({ slug, date, title: slug, excerpt: "Excerpt", tags: [], markdown: "" });

test("sorts newest first and same-day posts by slug, whatever the file order", () => {
  const posts = [post("b", "2026-05-01"), post("old", "2025-01-01"), post("a", "2026-05-01"), post("new", "2026-06-01")];
  const slugs = (list: typeof posts) => sortByDate(list).map(({ slug }) => slug);
  expect(slugs(posts)).toEqual(["new", "a", "b", "old"]);
  expect(slugs([...posts].reverse())).toEqual(["new", "a", "b", "old"]);
  expect(posts[0].slug).toBe("b");
});

test("groups newest years and posts first without mutating the source", () => {
  const posts = [post("old", "2025-02-08"), post("early", "2026-01-09"), post("late", "2026-05-01")];
  expect(groupBlogYears(posts)).toEqual([
    { year: "2026", posts: [posts[2], posts[1]] }, { year: "2025", posts: [posts[0]] },
  ]);
  expect(posts.map(({ slug }) => slug)).toEqual(["old", "early", "late"]);
  expect(groupBlogYears([])).toEqual([]);
});

test("finds older and newer posts, with nothing past either end", () => {
  const posts = [post("new", "2026-03-01"), post("mid", "2026-02-01"), post("old", "2026-01-01")];
  expect(getBlogNeighbours(posts, "mid")).toEqual({ older: posts[2], newer: posts[0] });
  expect(getBlogNeighbours(posts, "new")).toEqual({ older: posts[1], newer: undefined });
  expect(getBlogNeighbours(posts, "old")).toEqual({ older: undefined, newer: posts[1] });
  expect(getBlogNeighbours(posts, "missing")).toEqual({});
  expect(getBlogNeighbours([posts[0]], "new")).toEqual({ older: undefined, newer: undefined });
});

test("makes code and tables focusable on the page, but not in the shared HTML", () => {
  const html = renderMarkdown("```js\nlet a = 1;\n```\n\n| A | B |\n| - | - |\n| 1 | 2 |");
  expect(html).not.toContain("tabindex");
  const page = decorateArticleHtml(html);
  expect(page).toContain('<pre tabindex="0" role="group" aria-label="Code"><code');
  expect(page).toContain('<div class="blog-table-scroll" tabindex="0" role="group" aria-label="Table">');
});

test("authors cannot supply focus or ARIA attributes themselves", () => {
  const page = decorateArticleHtml(renderMarkdown('<p tabindex="5" role="alert" aria-label="x" onclick="x()">Hi</p>'));
  expect(page).toBe("<p>Hi</p>");
});

test("links images to the full-size file, once, and leaves linked images alone", () => {
  const page = decorateArticleHtml(renderMarkdown('![A "quoted" <b> alt](/images/blog/a.png)\n\n[![x](/images/blog/b.png)](https://example.com)\n\n![](/images/blog/c.png)'));
  expect(page.match(/class="blog-shot"/g)).toHaveLength(2);
  expect(page).toMatch(/<a class="blog-shot" href="\/images\/blog\/a\.png" target="_blank" rel="noopener noreferrer"><img/);
  expect(page).toContain('href="/images/blog/c.png"');
  expect(page).not.toContain('href="/images/blog/b.png"');
});

test("text that looks like tags is not decorated", () => {
  const page = decorateArticleHtml(renderMarkdown("Use `<pre>` and `<img src=\"x\">` here"));
  expect(page).not.toContain("tabindex");
  expect(page).not.toContain("blog-shot");
});

test("reserves space for uploaded images and ignores files outside the folder", () => {
  expect(blogImageSize("/images/blog/IMG_5668.jpg")).toEqual({ width: 1169, height: 948 });
  expect(blogImageSize("/images/blog/dev-health-ai-aug19.png")).toEqual({ width: 1395, height: 676 });
  for (const src of ["/images/blog/../../icon.png", "/images/blog/missing.png", "https://example.com/a.png", "/images/blog/a.svg"]) {
    expect(blogImageSize(src)).toBeUndefined();
  }
  expect(readImageSize(Buffer.from("not an image"))).toBeUndefined();
  expect(readImageSize(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBeUndefined();
  const page = decorateArticleHtml('<p><img src="/a.png" alt="" /></p>', () => ({ width: 4, height: 3 }));
  expect(page).toContain('<img width="4" height="3" src="/a.png" alt="" />');
});

test("marks the exact page and its section", () => {
  expect(navCurrent("/blog", "/blog")).toBe("page");
  expect(navCurrent("/blog/hello", "/blog")).toBe("true");
  expect(navCurrent("/blogs", "/blog")).toBeUndefined();
});
