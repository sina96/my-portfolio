import { afterEach, expect, test, vi } from "vitest";
import { addBlogRead, markBlogRead, parseBlogRead, readBlogSnapshot } from "@/app/(main)/blog/mailState";

afterEach(() => vi.unstubAllGlobals());

test("read history ignores malformed entries, keeps newest first and caps at 200", () => {
  expect(parseBlogRead("{!")).toEqual([]);
  expect(parseBlogRead('{"one":true}')).toEqual([]);
  expect(parseBlogRead('["one", "two-two", "one", null, "../unsafe"]')).toEqual(["one", "two-two"]);
  const history = JSON.stringify(Array.from({ length: 200 }, (_, i) => `post-${i}`));
  expect(parseBlogRead(addBlogRead(history, "post-3"))[0]).toBe("post-3");
  const next = parseBlogRead(addBlogRead(history, "new"));
  expect(next).toHaveLength(200);
  expect(next[0]).toBe("new");
  expect(next).not.toContain("post-199");
});

test("blocked storage keeps the read-neutral view and never breaks opening a message", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => { throw new Error("blocked"); },
    setItem: vi.fn(),
  });
  expect(readBlogSnapshot()).toBeNull();
  expect(() => markBlogRead("hello")).not.toThrow();
  expect(localStorage.setItem).not.toHaveBeenCalled();
});

test("a failed write keeps the inbox neutral until a later write succeeds", () => {
  const store = new Map<string, string>([["blog-read", '["older"]']]);
  let failWrites = true;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (failWrites) throw new Error("quota");
      store.set(key, value);
    },
  });
  expect(readBlogSnapshot()).toBe('["older"]');
  expect(() => markBlogRead("hello")).not.toThrow();
  expect(readBlogSnapshot()).toBeNull();

  failWrites = false;
  markBlogRead("hello");
  expect(parseBlogRead(readBlogSnapshot() ?? "")).toEqual(["hello", "older"]);
});
