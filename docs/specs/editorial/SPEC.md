# Editorial hills: design spec

The current design of the public site: a quiet editorial site under a strip of procedural pixel-art hills. It replaced the
Windows XP desktop, whose spec is in the git history. `/anita` is a separate
private page and not covered here. Code conventions and file locations are in `AGENTS.md`.

The rule that holds it together: **every page uses the same frame, with pixel illustrations.** No windows, cards or dashboards.

## 1. Frame

- **Order:** hill strip, navigation, content, footer. Normal document scrolling: nothing sticky, no snapping or parallax.
- **Navigation:** Sina Bastani (`/`), Blog, Notes, CV, Contact and the theme toggle. The current page is
  underlined and has `aria-current="page"`.
- **On phones:** name and an icon-only toggle on the first row, the links on the second. No menu button.
- **Footer:** Contact and CV on the left, with Home before them on a blog post. On the right, About this website (`/system`) above the copyright line. RSS sits beside the Blog and Notes titles and under each post.
- **Link previews:** a 1200x630 picture that looks like the top of a page by day: hill strip, title, one or two lines of text, then pixel Sina, name and address. A post has its own, with its excerpt and date. Every other page shows the name and tagline. Drawn by `lib/shareImage.tsx`, in Charis (the open version of Charter).
- Links and buttons outside running text have a tap area of at least 44×44px. At 320px rows may wrap, but never clip or make the
  page scroll sideways.

## 2. Pages

| Route | Content |
| --- | --- |
| `/` | Clickable pixel Sina, name, role and tagline, then the introduction; "Email me" is the one filled button. Then Latest posts (three) and Now side by side; on phones posts come first |
| `/blog` | Posts by year, newest first: date in the margin, linked title, excerpt. RSS icon beside the title, tags in a row of text links below |
| `/blog/tags/<tag>` | The same page with one tag's posts. Only for tags that have a post |
| `/blog/[slug]` | Title, date, article. Then its tags, reply by email, copy link, newer and older posts |
| `/notes` | Short notes in one stream, newest first. Date as permalink, title, type, text, source link, copy link. Own RSS |
| `/cv` | Short introduction, CV as PDF or Markdown, latest experience (one client), personal projects (`#projects`) with a picture each, Off the clock |
| `/contact` | Title with pixel Sina, one sentence, then Email, LinkedIn and GitHub in a row, and a quiet link to `/pgp` |
| `/pgp` | Encrypt a message to Sina in the browser, copy it, open an email. Checking a signature is closed by default. Then the public key: address, fingerprint, dates, download, copy |
| `/system` | "Sina’s website" (called System in this spec and the code). Technical colophon with four text tabs: Overview, Network, Security, Updates |
| 404 | "Page not found" with pixel Sina and links to Home and the Blog. The status is a real 404 |

- **Home:** at most three posts, title and date only. Now shows the `SITE_NOW` entries that have a value and the month they were
  updated. A section with nothing to show is left out and the other takes the full width; without both, the page ends after the buttons.
- **Post:** the article reads normally without JavaScript. Long code and tables scroll inside themselves and work by keyboard.
  Printing gives title, date and article in black on white.
- **Notes:** seven types: Read, Watch, Learned, Liked, Thought, Tool and Wishlist. `/notes#<filename>` brings that note into view. An empty page
  says so in one sentence and the feed stays valid.
- **System:** a snapshot from build time, not live monitoring; `tests/system.test.ts` checks it against the repo's configuration.
  Tabs work by keyboard and by hash link (`#general` is Overview). The request highlight on Network runs once when the tab opens.
- **Pixel Sina** says something short when clicked. The greeting is also announced to screen readers.

## 3. Colours

| | Day | Night |
| --- | --- | --- |
| Paper | `#ffffff` | `#0b1030` |
| Ink | `#14204a` | `#ecebff` |
| Muted | `#4a5880` | `#aeb3dc` |
| Link | `#124f9f` | `#a9caff` |
| Button and its text | `#124f9f`, `#ffffff` | `#ffd36b`, `#14204a` |
| Line | `#cdd8ea` | `#333c6b` |
| Code background | `#eff4fb` | `#151a3d` |

The strip has green grass; nothing else is green except in illustrations. AA contrast in both themes. Links in running text are underlined.

## 4. Type and layout

- `Charter, "Bitstream Charter", "Iowan Old Style", Georgia, serif`, 18px on desktop and 17px on phones. Sizes and breakpoints use `rem`, so everything follows the browser's text size. Code uses a system
  monospace stack with IBM Plex Mono as fallback, not preloaded.
- An 860px container with a margin column on the left, where dates and years hang. Below 900px the column goes and dates sit above
  their titles. Below 760px the gutters are 20px.

## 5. Hill strip and motion

- 144px on the homepage (96px on phones), 72px elsewhere (52px on phones).
- Drawn by the seeded generator in `utils/hillScene.ts`, cropped at the crest, and dithered to transparent at the bottom so the page
  colour shows through.
- Clouds, stars and glints move in steps. They pause off screen and in hidden tabs.
- **Reduced motion** stops everything: the strip, the sunset, the System highlight and pixel Sina's wave.

## 6. Day and night

- The first visit follows the system setting. The theme is set before the first paint, so there is no flash.
- On the homepage the toggle plays a sunset in the strip: ten frames in about 1.5 seconds, backwards for sunrise. The page colours
  switch once, halfway. Pressing the toggle again turns it round from the frame on screen.
- The choice is saved, and the toggle's label changes, at once. Leaving the page finishes the change immediately.
- Other pages and reduced motion switch instantly.
