import { expect, test, vi } from "vitest";
import { getPublicCVMarkdown, toPublicMarkdown } from "@/app/(site)/data/cv";
import { CV_INTRO, LATEST_EXPERIENCE, OFF_THE_CLOCK } from "@/app/(site)/cv/cvPage";
import { GET } from "@/app/cv.md/route";
import { currentNow } from "@/lib/site";

const FIXTURE = `---
name: Example Person
header:
  - text: <span>Software Developer</span>
  - text: '<span data-icon="tabler:phone"></span> (+46) 701234567'
  - text: Call me
    link: tel:+46701234567
  - text: <span></span> person@example.com
    link: mailto:person@example.com
  - text: Github
    link: https://github.com/example
  - text: Site
    link: https://example.com
---
<!-- LAST UPDATED: 2 May 2026 -->
<!-- private comment -->
## Profile
Built a few things. [Ring me](tel:+46701234567)

## Job experiences
**Example Job**
  ~ 06/2025 - *Present*

- Improved reliability.

## Skills & Merits
**Certificates:** First, Second

**Tools and Frameworks:** React, Git.
`;

test("starts with the name, role and links, without the phone, comments or frontmatter", () => {
  const markdown = toPublicMarkdown(FIXTURE);
  expect(markdown.split("\n\n## Profile\n")[0]).toBe([
    "# Example Person\n\nSoftware Developer\n",
    "- [person@example.com](<mailto:person@example.com>)", "- [Github](<https://github.com/example>)", "- [Site](<https://example.com>)",
  ].join("\n"));
  expect(markdown).not.toMatch(/701234567|tel:|<!--|^---|name: Example Person|Ring me/);
});

test("keeps only plain email and https links in the header", () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const links = [
      "javascript:alert(1)", "http://example.com", "https://user:secret@example.com", "mailto:person@example.com?bcc=other@example.com",
      "/relative", "https://example.com/>x", "https://example.com/ok",
    ];
    const header = links.map((link, index) => `  - text: ${JSON.stringify(`[Link] ${index}`)}\n    link: ${JSON.stringify(link)}`).join("\n");
    expect(toPublicMarkdown(`---\nname: Test\nheader:\n${header}\n---\nBody`)).toBe("# Test\n\n- [\\[Link\\] 6](<https://example.com/ok>)\n\nBody");
    expect(warning).toHaveBeenCalledTimes(2);
  } finally {
    warning.mockRestore();
  }
});

test("returns a harmless fallback for malformed YAML", () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    expect(toPublicMarkdown("---\nheader: [\n---\n## Profile\nExample")).toBe("# Sina Bastani");
    expect(warning).toHaveBeenCalledOnce();
  } finally {
    warning.mockRestore();
  }
});

const NEW_FORMAT = `---
name: Example Person
header:
  - text: <span>Software Engineer | Backend</span>
  - text: <span class="iconify" data-icon="tabler:phone"></span> (+46) 701234567
  - text: person@example.com
    link: mailto:person@example.com
---
<!-- LAST UPDATED: update before exporting -->
## Profile
Builds things.

## Professional Experience
**Example Consulting**
  ~ 2020 - *Present*

### Client — Team
  ~ 06/2025 - *Present*

*Backend Developer*

- Shipped a migration.

## Core Skills
**Backend:** Java, Spring

**Cloud:** AWS S3, SQS

## Education & Certifications
**Example University** — B.S.
  ~ Stockholm, SE | 2017 - 2020

## Languages

Swedish (fluent), English (fluent)
`;

test("removes formatted national phone numbers but keeps date ranges", () => {
  const source = NEW_FORMAT.replace("Builds things.", "Builds things.\n\nPhone: 070-012 82 99\n\nOr call 08.123 456 78 any time.")
    .replace("Shipped a migration.", "Shipped a migration, call 070-012 82 99.");
  const markdown = toPublicMarkdown(source);
  expect(markdown).not.toMatch(/070-012|82 99|08\.123|456 78|Phone:/);
  expect(markdown).toContain("Or call");
  expect(markdown).toContain("06/2025 - *Present*");
});

test("serves the same safe Markdown at /cv.md", async () => {
  const response = GET();
  expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  const text = await response.text();
  expect(text).toBe(getPublicCVMarkdown());
  expect(text).toMatch(/^# Sina Bastani\n/);
  expect(text).not.toMatch(/tel:|<!--|tabler|\+46/);
});

test("keeps the page's own copy out of the Markdown", () => {
  const markdown = getPublicCVMarkdown();
  const personal = [CV_INTRO, ...LATEST_EXPERIENCE.map(({ text }) => text), "Off the clock", ...OFF_THE_CLOCK.flatMap(({ detail, href }) => [detail, href])];
  for (const text of personal) expect(markdown).not.toContain(text);
});

test("leaves out Now entries without a value", () => {
  expect(currentNow([{ label: "building", value: "things" }, { label: "reading", value: "" }, { label: "in", value: "  " }]))
    .toEqual([{ label: "building", value: "things" }]);
});

// Made-up numbers. Each is tried in a bullet and in running text.
test.each([
  "(070) 123 45 67", "(070)-1234567", "(08) 123 456 78", "(08) 12 34 56", "(0)70 123 45 67", "(070-123 45 67)",
  "+46 (0)70 123 45 67", "+46(0)701234567", "+46 (0) 70-123 45 67", "(+46) (0)70 123 45 67", "+46 (070) 123 45 67",
  "+44 (0)20 7946 0958", "+1 (555) 010-9999", "+46 8 123 456",
  "0046 70 123 45 67", "00 46 (0)70 123 45 67", "070/123 45 67", "08/123 456 78",
  "070\u00a0123\u00a045\u00a067", "070–123 45 67", "_070-123 45 67_", "070-**123** 45 67",
  "0701234567", "46701234567", "070.123.45.67",
])("removes the phone number %s", (phone) => {
  const markdown = toPublicMarkdown(NEW_FORMAT.replace("Shipped a migration.", `Shipped it, call ${phone} today.`).replace("Builds things.", `Builds things. Mobile: ${phone}`));
  expect(markdown).toMatch(/^- Shipped it, call\b.*\btoday\.$/m);
  // Whatever is left on those two lines may not contain a run of digits, however it is separated.
  for (const line of markdown.split("\n").filter((value) => /Shipped it|Builds things/.test(value))) expect(line).not.toMatch(/\d/);
});

test("keeps dates, versions and amounts that only resemble phone numbers", () => {
  const kept = [
    "06/2025 - 05/2026", "2018 - 2020", "2018 (2019) 2020", "2026-12-28", "Java 8, 11, 17 and 21", "0.12345678 seconds",
    "10 000 000 orders", "99.95% uptime", "5+ years", "AZ-900", "04/2023 – 05/2025", "2017-2020, 2021-2025",
  ];
  for (const text of kept) {
    expect(toPublicMarkdown(NEW_FORMAT.replace("Shipped a migration.", `Shipped (${text}) here.`))).toContain(`Shipped (${text}) here.`);
  }
});

test("drops header entries with a phone number in any of these forms", () => {
  for (const phone of ["(070) 123 45 67", "+46 (0)70–123 45 67", "070/123 45 67"]) {
    const markdown = toPublicMarkdown(NEW_FORMAT.replace("(+46) 701234567", phone));
    expect(markdown).toMatch(/^# Example Person\n\nSoftware Engineer \| Backend\n\n- \[person@/);
    expect(markdown).not.toMatch(/123|45 67/);
  }
});

test.each([
  "070&nbsp;123&nbsp;45&nbsp;67", "&#43;46 70 123 45 67", "&#x2b;46701234567", "070·123·45·67", "070 • 123 • 45 • 67", "070\u2003123\u200245\u200367",
  "070\u2212123\u221245\u221267", "070\\-123 45 67", "070<br>123 45 67", "<span>070</span> <span>123</span> <span>45</span> <span>67</span>", "46 70 123 45 67",
])("removes a phone number written as %s", (phone) => {
  const markdown = toPublicMarkdown(`---\nname: Test\nheader:\n  - text: "Developer"\n  - text: ${JSON.stringify(phone)}\n---\nCall ${phone} now`);
  expect(markdown.replace(/<[^>]*>/g, "")).not.toMatch(/\d/);
  expect(markdown).toMatch(/Call [^\n]*now/);
});

test("leaves other escaped text as it was written", () => {
  const text = "Tom &amp; Jerry, a &lt; b, &#42;not bold&#42;, &copy; 2019 &ndash; 2026";
  expect(toPublicMarkdown(`---\nname: Test\nheader: []\n---\n${text}`)).toContain("Tom &amp; Jerry, a &lt; b, &#42;not bold&#42;, &copy; 2019 – 2026");
});

test("stays fast on long runs of digits and separators", () => {
  const start = performance.now();
  toPublicMarkdown(NEW_FORMAT.replace("Builds things.", ["0 ".repeat(20000), "+4(".repeat(10000), "0(".repeat(20000), "1".repeat(40000)].join("\n")));
  expect(performance.now() - start).toBeLessThan(1000);
});

test.each(["070-123 45 67", "+46 (0)70 123 45 67", "070&nbsp;123&nbsp;45&nbsp;67", "070<br>123<b>45</b>67", "tel:0701234567"])("never shows a name with the phone number %s", (phone) => {
  expect(toPublicMarkdown(`---\nname: ${JSON.stringify(`Test ${phone}`)}\nheader: []\n---\nBody`)).toBe("# Sina Bastani\n\nBody");
});

test.each(["js", "javascript", "JS"])("never runs %s frontmatter", (language) => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    expect(toPublicMarkdown(`---${language}\n{ name: (globalThis.ranFromCV = "Test"), header: [] }\n---\nBody`)).toBe("# Sina Bastani");
    expect(globalThis).not.toHaveProperty("ranFromCV");
    expect(warning).toHaveBeenCalledOnce();
  } finally {
    warning.mockRestore();
  }
});
