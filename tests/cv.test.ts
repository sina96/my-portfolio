import { expect, test, vi } from "vitest";
import { getCVContent, parseCV } from "@/app/(site)/data/cv";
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

test("extracts header links and excludes phone from both public views", () => {
  const cv = parseCV(FIXTURE);
  expect(cv.header).toMatchObject({ name: "Example Person", role: "Software Developer" });
  expect(cv.header.links.map((link) => link.kind)).toEqual(["email", "github", "site"]);
  expect(cv.copyMarkdown).toMatch(/^# Example Person\n\nSoftware Developer/);
  expect(cv.copyMarkdown).not.toMatch(/701234567|tel:|<!--|^---|name: Example Person|Ring me/);
  expect(JSON.stringify(cv)).not.toMatch(/701234567|tel:/);
});

test("returns a harmless fallback for malformed YAML", () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const cv = parseCV("---\nheader: [\n---\n## Profile\nExample");
    expect(cv.header.links).toEqual([]);
    expect(cv.copyMarkdown).toBe("# Sina Bastani");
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

test("removes formatted national phone numbers from every public view but keeps date ranges", () => {
  const source = NEW_FORMAT.replace("Builds things.", "Builds things.\n\nPhone: 070-012 82 99\n\nOr call 08.123 456 78 any time.")
    .replace("Shipped a migration.", "Shipped a migration, call 070-012 82 99.");
  const cv = parseCV(source);
  expect(JSON.stringify(cv)).not.toMatch(/070-012|82 99|08\.123|456 78|Phone:/);
  expect(cv.copyMarkdown).toContain("Or call");
  expect(cv.copyMarkdown).toContain("06/2025 - *Present*");
});

test("serves the same safe Markdown at /cv.md", async () => {
  const response = GET();
  expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  const text = await response.text();
  expect(text).toBe(getCVContent().copyMarkdown);
  expect(text).toMatch(/^# Sina Bastani\n/);
  expect(text).not.toMatch(/tel:|<!--|tabler|\+46/);
});

test("keeps the page's own copy out of the Markdown", () => {
  const { copyMarkdown } = getCVContent();
  const personal = [CV_INTRO, ...LATEST_EXPERIENCE.map(({ text }) => text), "Off the clock", ...OFF_THE_CLOCK.flatMap(({ detail, href }) => [detail, href])];
  for (const text of personal) expect(copyMarkdown).not.toContain(text);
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
])("removes the phone number %s from every public view", (phone) => {
  const cv = parseCV(NEW_FORMAT.replace("Shipped a migration.", `Shipped it, call ${phone} today.`).replace("Builds things.", `Builds things. Mobile: ${phone}`));
  expect(cv.copyMarkdown).toMatch(/^- Shipped it, call\b.*\btoday\.$/m);
  // Whatever is left on those two lines may not contain a run of digits, however it is separated.
  for (const line of cv.copyMarkdown.split("\n").filter((value) => /Shipped it|Builds things/.test(value))) expect(line).not.toMatch(/\d/);
});

test("keeps dates, versions and amounts that only resemble phone numbers", () => {
  const kept = [
    "06/2025 - 05/2026", "2018 - 2020", "2018 (2019) 2020", "2026-12-28", "Java 8, 11, 17 and 21", "0.12345678 seconds",
    "10 000 000 orders", "99.95% uptime", "5+ years", "AZ-900", "04/2023 – 05/2025", "2017-2020, 2021-2025",
  ];
  for (const text of kept) {
    const cv = parseCV(NEW_FORMAT.replace("Shipped a migration.", `Shipped (${text}) here.`));
    expect(cv.copyMarkdown).toContain(`Shipped (${text}) here.`);
  }
});

test("drops header entries with a phone number in any of these forms", () => {
  for (const phone of ["(070) 123 45 67", "+46 (0)70–123 45 67", "070/123 45 67"]) {
    const cv = parseCV(NEW_FORMAT.replace("(+46) 701234567", phone));
    expect(cv.header.role).toBe("Software Engineer | Backend");
    expect(cv.copyMarkdown).not.toMatch(/123|45 67/);
  }
});

test.each([
  "070&nbsp;123&nbsp;45&nbsp;67", "&#43;46 70 123 45 67", "&#x2b;46701234567", "070·123·45·67", "070 • 123 • 45 • 67", "070\u2003123\u200245\u200367",
  "070\u2212123\u221245\u221267", "070\\-123 45 67", "070<br>123 45 67", "<span>070</span> <span>123</span> <span>45</span> <span>67</span>", "46 70 123 45 67",
])("removes a phone number written as %s", (phone) => {
  const { copyMarkdown } = parseCV(`---\nname: Test\nheader:\n  - text: "Developer"\n  - text: ${JSON.stringify(phone)}\n---\nCall ${phone} now`);
  expect(copyMarkdown.replace(/<[^>]*>/g, "")).not.toMatch(/\d/);
  expect(copyMarkdown).toMatch(/Call [^\n]*now/);
});

test("leaves other escaped text as it was written", () => {
  const text = "Tom &amp; Jerry, a &lt; b, &#42;not bold&#42;, &copy; 2019 &ndash; 2026";
  expect(parseCV(`---\nname: Test\nheader: []\n---\n${text}`).copyMarkdown).toContain("Tom &amp; Jerry, a &lt; b, &#42;not bold&#42;, &copy; 2019 – 2026");
});

test("stays fast on long runs of digits and separators", () => {
  const start = performance.now();
  parseCV(NEW_FORMAT.replace("Builds things.", ["0 ".repeat(20000), "+4(".repeat(10000), "0(".repeat(20000), "1".repeat(40000)].join("\n")));
  expect(performance.now() - start).toBeLessThan(1000);
});
