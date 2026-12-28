import { expect, test, vi } from "vitest";
import { getCVContent, parseCV } from "@/app/(site)/data/cv";
import { ABOUT_INTRO, OFF_THE_CLOCK } from "@/app/(site)/about/about";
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
    expect(cv.experience).toEqual([]);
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

test("groups assignments under their employer, with years, role and first bullet", () => {
  const cv = parseCV(NEW_FORMAT.replace("## Languages", "## Additional Experience\n**Example University** — Tutor\n  ~ 2018 - 2020\n\n- Ran [workshops](https://example.com) in `SQL`.\n- More.\n\n## Languages"));
  expect(cv.experience).toEqual([
    { name: "Example Consulting", years: "2020 – now", role: "", summary: "", assignments: [
      { name: "Client — Team", years: "2025 – now", role: "Backend Developer", summary: "Shipped a migration." },
    ] },
    { name: "Example University", years: "2018 – 2020", role: "Tutor", summary: "Ran workshops in SQL.", assignments: [] },
  ]);
});

test("shows one year for an entry that starts and ends in it, and keeps entries without an employer", () => {
  const cv = parseCV("---\nname: A\nheader: []\n---\n## Experience\n### Shop\n~ 03/2021 - 05/2021\n\n*Developer*");
  expect(cv.experience).toEqual([{ name: "Shop", years: "2021", role: "Developer", summary: "", assignments: [] }]);
});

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

test("reads the real employment history, and keeps the page's own copy out of the Markdown", () => {
  const { experience, copyMarkdown } = getCVContent();
  expect(experience.length).toBeGreaterThan(0);
  for (const entry of experience.flatMap((employer) => [employer, ...employer.assignments])) {
    expect(entry.name).not.toBe("");
    expect(entry.years).toMatch(/^\d{4}( – (\d{4}|now))?$/);
  }
  const personal = [...ABOUT_INTRO, "Off the clock", ...OFF_THE_CLOCK.flatMap(({ detail, href }) => [detail, href])];
  for (const text of personal) expect(copyMarkdown).not.toContain(text);
});

test("leaves out Now entries without a value", () => {
  expect(currentNow([{ label: "building", value: "things" }, { label: "reading", value: "" }, { label: "in", value: "  " }]))
    .toEqual([{ label: "building", value: "things" }]);
});

// Made-up numbers. Each is tried in a bullet, which reaches both the experience summary and the Markdown.
test.each([
  "(070) 123 45 67", "(070)-1234567", "(08) 123 456 78", "(08) 12 34 56", "(0)70 123 45 67", "(070-123 45 67)",
  "+46 (0)70 123 45 67", "+46(0)701234567", "+46 (0) 70-123 45 67", "(+46) (0)70 123 45 67", "+46 (070) 123 45 67",
  "+44 (0)20 7946 0958", "+1 (555) 010-9999", "+46 8 123 456",
  "0046 70 123 45 67", "00 46 (0)70 123 45 67", "070/123 45 67", "08/123 456 78",
  "070\u00a0123\u00a045\u00a067", "070–123 45 67", "_070-123 45 67_", "070-**123** 45 67",
  "0701234567", "46701234567", "070.123.45.67",
])("removes the phone number %s from every public view", (phone) => {
  const cv = parseCV(NEW_FORMAT.replace("Shipped a migration.", `Shipped it, call ${phone} today.`).replace("Builds things.", `Builds things. Mobile: ${phone}`));
  const summary = cv.experience[0].assignments[0].summary;
  expect(summary).toMatch(/^Shipped it, call\b.*\btoday\.$/);
  expect(summary).not.toMatch(/\d/);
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
    expect(cv.experience[0].assignments[0].summary).toBe(`Shipped (${text}) here.`);
  }
});

test("drops header entries with a phone number in any of these forms", () => {
  for (const phone of ["(070) 123 45 67", "+46 (0)70–123 45 67", "070/123 45 67"]) {
    const cv = parseCV(NEW_FORMAT.replace("(+46) 701234567", phone));
    expect(cv.header.role).toBe("Software Engineer | Backend");
    expect(cv.copyMarkdown).not.toMatch(/123|45 67/);
  }
});

test("stays fast on long runs of digits and separators", () => {
  const start = performance.now();
  parseCV(NEW_FORMAT.replace("Builds things.", ["0 ".repeat(20000), "+4(".repeat(10000), "0(".repeat(20000), "1".repeat(40000)].join("\n")));
  expect(performance.now() - start).toBeLessThan(1000);
});
