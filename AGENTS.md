# AGENTS.md

Guidance for coding agents working on this repo: Sina Bastani's personal site. It's a Next.js App Router
site styled as a Windows XP desktop over procedural pixel-art hills ("XP Hills"), with a blog, CV,
contact/availability page, and a password-protected Sveltia CMS.

**Read before UI work:** [`docs/specs/xp-hills/SPEC.md`](docs/specs/xp-hills/SPEC.md) is the source of
truth for the design and behaviour. Keep it in sync when you change behaviour.

The site is moving from the XP desktop to a quieter editorial frame, one page at a time. `(main)` holds the
XP pages, `(site)` the new ones (so far `/`, `/blog`, `/blog/[slug]`, `/notes`, `/about`, `/contact` and `/system`, plus the 404). Rules for the new frame are under "Editorial frame".

## Commands

```bash
bun install          # Node 24 + the Bun version pinned in package.json
bun run dev          # dev server (Turbopack); bun run dev:webpack for Webpack
bun run build        # production build
bun run start        # serve the build (use PORT=xxxx to avoid clashing with a running dev server)
bun run lint         # ESLint flat config (eslint.config.mjs); 2 known <img> warnings in /anita
bun run typecheck    # tsc --noEmit
bun run test         # Vitest (tests/*.test.ts); bun run test -t "name" for one test
tofu -chdir=infra plan   # Cloudflare (needs ~/.config/sinabastani/tofu.env sourced); see docs/howto/INFRA.md
```

CI (`.github/workflows/ci.yml`) runs `bun install --frozen-lockfile`, lint, typecheck, test, build.
Run all four before calling a task done. Renovate opens dependency PRs on Mondays; majors are disabled.

## Project map

```
src/
  proxy.ts                    # Next 16 "middleware": /admin access check + 308s for legacy /?tab=
  lib/
    site.ts                   # SITE_URL, social links, CONTACT_URL, SITE_STATUS, SITE_ROLE_LINE, SITE_NOW
    theme.ts                  # theme store (useSyncExternalStore) used by useTheme()
    adminAccess.ts            # /admin gate: Cloudflare Access JWT on ADMIN_HOST, Basic Auth fallback
    cfAccess.ts               # Cloudflare Access JWT verification (Web Crypto, cached team keys)
    basicAuth.ts              # constant-time admin credential check
    jsonLd.tsx, shareImage.tsx, xml.ts, rss.ts (buildRss, shared by both feeds)
  app/
    layout.tsx                # root: fonts, pre-paint theme script, ALL (main) CSS imports
    not-found.tsx             # editorial 404 with pixel Sina
    sitemap.ts, robots.ts, opengraph-image.tsx, feed.xml/route.ts, cv.pdf/route.ts, cv.md/route.ts
    api/availability/         # route.ts + ics.ts (server-only calendar parsing)
    admin/[[...path]]/route.ts# Sveltia CMS (HTML, config, editor components) behind adminAccessFailure
    anita/                    # private page, Tailwind, must stay visually unchanged
    (site)/                   # the editorial frame (new pages)
      layout.tsx, siteNav.ts, frame.css   # hill strip, navigation, footer; `.site-` styles and tokens
      components/             # HillStrip (canvas) + hillStripCanvas, SiteNav, SiteFooter, SkipLink, IconLinks, PixelSina (clickable mascot), CopyLink, FeedLink, HashHistory, useFeedback
      page.tsx, home.ts       # homepage: introduction, newest post, projects (draft copy and links)
      about/                  # page, CVActions, about.ts (draft copy and personal links)
      contact/                # page
      system/                 # page, SystemTabs, NetworkDiagram, SystemGlyph, system.css
      notes/                  # page, feed.xml/route.ts, noteFeedItem.ts
      blog/page.tsx           # Blog: posts by year
      blog/[slug]/            # article page, ArticleActions, articleHtml, imageSize, share image
    (main)/                   # the XP desktop
      XpShell.tsx, layout.tsx # shell + window manager for all public pages
      blog/ (unused inbox), contact/ (unused ContactWindows), availability/
      components/             # HillScene, XpWindow(+Manager), Taskbar, TaskPane, DesktopNavigation,
                              # HomeHero, DesktopIcon, XpNavLink, TrayBalloon, PixelDesk (parked), BlogList, AvailabilityWidget, navPlaces, returnPath
      hooks/                  # useLandingGlide, useLandingVisit, useWallpaperScroll, useReadingTaskbar, useTheme, useReturnPath
      utils/                  # hillScene.ts, pixelDesk.ts (pure, seeded generators), sanitizeHtml.ts
      data/                   # blogPosts.ts, notes.ts, cv.ts, availability.ts, system.ts (server-side data)
      *.css                   # site (tokens), hills, scenery, hero, navigation, panels, blog, pixelDesk
  content/blog/*.md           # posts (CMS writes here)
  content/notes/*.md          # notes (CMS writes here)
  content/cv/                 # sina-cv.md (source) + sina-cv-pdf.pdf
tests/                        # content, notes, article, cv, hillScene, pixelDesk, blogMail, basicAuth, availabilityCache, system
docs/specs/xp-hills/          # SPEC.md (current design) + sketch.html (scene technique reference)
docs/howto/, docs/changelogs/, docs/archive/   # how-tos, dated change notes, history
infra/                        # OpenTofu: Cloudflare DNS, email, TLS, Access (state in R2; CI: .github/workflows/infra.yml)
```

## Invariants and gotchas

`data/system.ts` mirrors `infra/` and `next.config.mjs`; `tests/system.test.ts` fails when they differ: update both in the same PR.

These cost time during the redesign. Don't regress them.

**Layout and navigation**
- The old landing page (`HomeHero`, glide, scenery, wallpaper scroll) is no longer mounted. Its rules below apply only until it is removed.
- All XP pages share the Primary taskbar and tray theme toggle. It's always visible on `/`; on
  sub-pages `useReadingTaskbar` auto-hides it while reading, with keyboard bridges around the inert
  bar. Only the desktop landing content view has a Places pane. Keep sub-page in-window nav rows.
- Every XP page has a fixed viewport-grid wallpaper behind its windows (sub-pages: static 30% veil, no
  transition). On the landing, `useWallpaperScroll` drives the half-screen visual transition and pauses ambient motion at full dim.
  `useLandingGlide` keeps the desktop hill/content stops; mobile scrolls natively and only snaps
  before the first-window stop (12px from the top) when no touch is active. Reduced motion has no
  parallax, glide or snap.
- Home on `/` restores all windows first, then glides (desktop) or
  scrolls to the top (mobile, reduced motion). Logic lives in the window manager, not in the nav components.

**Windows**
- Every `XpWindow` needs a stable, explicit `id`. State resets per route.
- Minimize hides the whole window after a stepped taskbar outline (instant with reduced motion).
  Close also removes its task button. Maximize is decorative.
- `desktopApp` excludes the hero from the closed-all count, but Restore all and Home reopen it too.
  One closed content window gets a partial restore link; all closed content windows show the shared
  “Desktop” dialog. Scenery starts only from “Show me the hills”; its reveal is one-shot.
- Mobile window title bars stick inside the window, except the hero and in print.

**Hill scene and pixel art**
- Generators are pure and seeded (`mulberry(1987)`). The determinism tests in `tests/` must keep passing.
  If you change output on purpose, update them.
- Theme comes from `data-theme`, never `prefers-color-scheme` directly. Motion uses `steps()`, and
  everything is off under `prefers-reduced-motion`.

**Styling**
- All `(main)` CSS and `xp.css` are imported once in `src/app/layout.tsx`. That avoids unused-preload
  warnings and keeps CSS order stable. `xp.css` styles bare `button`s globally. If you touch CSS
  loading, confirm `/anita` is pixel-identical (it has its own Tailwind in `anita/anita.css`).
- Use the tokens in `site.css` (`--page`, `--ink`, `--muted`, `--accent`, `--link`, `--line`,
  `--window-body`, `--heading`, `--chrome`, `--mono`). Keep AA contrast in both themes.
- `xp.css` also paints `[role="tabpanel"]` (and other widgets) with fixed light gradients. When you
  use ARIA widget roles inside themed windows, override their background or dark mode breaks.
- Fonts are system first (Trebuchet / Verdana / Lucida Console), with `next/font` fallbacks (Fira Sans,
  PT Sans, IBM Plex Mono) that are **not preloaded**.
- `<html>` has `data-scroll-behavior="smooth"`. Keep it, or Next warns on route changes.

**Editorial frame (`(site)`)**
- Never mount `XpWindowManager` there, and never serve one URL from both route groups. Shared modules stay in `(main)`.
- `frame.css` is imported last in `src/app/layout.tsx`, because it undoes `xp.css`'s bare element styles
  (buttons, scrollbars). Links and buttons keep a tap area of at least 44x44px; rows may wrap at 320px.
- Don't use plain `<a href="#section">` links. The browser adds a history entry that Next.js ignores, so Back then
  changes the address but not the page. Use `next/link`, or move focus like `SkipLink`. `HashHistory` in the layout repairs
  entries made from the address bar.
- `SITE_NAV` lists only pages that exist. `useReturnPath()` and `returnPath.ts` have no reader any more and wait for removal.
- `/` is taller at the top (`:has(.site-home)`) and the only page where a theme change plays the ten-frame sunset. `HillStrip` sets
  `data-theme-ready` when it can, and finishes a running one before another page is painted.
- During a sunset `data-theme` changes halfway, but `data-theme-target` has the chosen theme from the start. Labels
  that describe the choice, like the toggle, follow the target.
- No XP windows in the frame, also not as decoration. `xp.css` paints `[role="tabpanel"]` and `menu[role="tablist"]` as window
  parts, so System's tabs are a `div` and `system.css` resets the panels.
- System's tab ids are its public hash links (`general` is labelled Overview). Each tab replaces the history entry, so Back leaves the page.
- `HillStrip` crops the shared generator at the crest. It pauses off screen, in hidden tabs and under reduced motion.

**Hydration and theme**
- The inline pre-paint script in `layout.tsx` sets `data-theme` before paint. Don't read localStorage
  in render. Use `useTheme()` in client components and `[data-theme]` selectors in CSS.
- Render clocks and other time- or storage-dependent UI after mount only. Wrap all storage access in try/catch.

**Status dot:** change availability by editing `SITE_STATUS` in `src/lib/site.ts` (`busy` = red,
`available` = green). Don't hard-code colours elsewhere.

## Content

**Blog** (`src/content/blog/*.md`, loader `data/blogPosts.ts`)
- Frontmatter: `title`, `date` (`YYYY-MM-DD`), `excerpt` required, optional `hidden: true`. Posts with an
  invalid date or `hidden: true` are excluded everywhere, and so is any `hidden` value that isn't a boolean (lists, routes, static params, RSS, sitemap).
- Rendering goes through `renderBlogMarkdown()`: sanitized HTML, highlight.js, tables wrapped in
  `.blog-table-scroll`, CMS spacer markers. Keep typography scoped to `.blog-post-content` (`blog.css`).
- `decorateArticleHtml()` adds focusable code and tables, full-size image links and image dimensions **after**
  sanitizing, on the page only. Don't allow those attributes in author content; RSS keeps the plain HTML.
- Posts sort by date, then slug, so same-day posts have a stable order for older/newer links.
- Posts and the `/blog` archive are static (`generateStaticParams`, `dynamicParams = false`) and need no
  JavaScript. `groupBlogYears()` groups published dates into years. RSS stays static.
- `(main)/blog/` (inbox, toolbar, `mailState.ts`) is unused and waits for removal. Nothing writes `blog-read`
  any more; leave what visitors already have stored.
- Authoring and CMS guide: `docs/howto/ADDING_BLOG_POSTS.md`. Uploaded images go to `public/images/blog/`.
- Showcase posts exist for manual validation. Don't treat them as product content.

**Notes** (`src/content/notes/*.md`, loader `data/notes.ts`)
- Frontmatter: `title`, `date`, `type` (`read`, `watch`, `learned`, `liked` or `thought`), optional `url` (http(s); required for
  `read` and `watch`) and `hidden`. `learned` and `thought` need text, `liked` needs one of the two. A note with a mistake is skipped with a warning and never fails the build.
- The permalink and the feed ID are `/notes#<filename>`, so never rename a published file. A new title changes nothing.
- The homepage entry, `/notes` and `/notes/feed.xml` read `getAllNotes()`. `/feed.xml` has blog posts only. With no notes
  the homepage entry disappears and Blog takes the full width.
- The types are also listed in the CMS config; `tests/notes.test.ts` fails when they differ. A `preSave` hook in the admin
  route repeats the link and text rules, so the CMS refuses an incomplete note. Guide: `docs/howto/ADDING_NOTES.md`.

**About and CV** (`/about`; `/cv` redirects there permanently)
- The page has its own short copy in `(site)/about/about.ts`, plus employers and assignments read from the CV. It never
  shows the whole CV; that is what `/cv.pdf` and `/cv.md` are for.
- Source: `src/content/cv/sina-cv.md` (OhMyCV frontmatter: name, role, links). `data/cv.ts` parses it into header,
  experience and copy-safe Markdown. `/cv.md` serves that Markdown, and "Copy Markdown" fetches the same address.
- Expected Markdown shape (keep it when you replace the CV with a new export):
  - Experience comes from every `## … Experience` section, in file order.
  - `**Employer**` or `**Employer** — Role` starts an employer; `### Client — Team` below it is an assignment.
  - Below each: `~ dates | place` (only the years are shown), `*Role*`, and bullets (only the first is shown, so put
    the best one first).
- **Phone numbers must never reach the web page or the public Markdown** (tests cover this). The PDF
  (`/cv.pdf`) is served unchanged. HTML comments are removed from the Markdown.

**Availability**
- `/api/availability` → `ics.ts` reads `AVAILABILITY_ICS_URLS_JSON` (remote feeds) and/or
  `AVAILABILITY_ICS_FILE_PATHS_JSON` (files under the gitignored `private/availability/`). Missing or
  all failed sources fall back to mock data; failed loads are logged once per retry window. The API
  deduplicates source fetches across weeks. Healthy CDN responses cache for five minutes; partial or
  mock responses cache for at most one minute.
- `/availability` shows the widget. Nothing links there any more, and `/contact` never requests the API.

## Security rules

- HTML from Markdown/CMS goes through `sanitizeHtml()` before `dangerouslySetInnerHTML`. No exceptions.
- Validate slugs (`/^[a-zA-Z0-9_-]+$/`) and verify resolved paths stay inside their directory (blog
  loader, ICS files).
- `/admin` is protected twice: by `proxy.ts` and inside the route handler, both via
  `adminAccessFailure` (`lib/adminAccess.ts`). Two modes:
  - **Cloudflare Access** (production, `ADMIN_HOST` set): other hosts 308 to `ADMIN_HOST`; there a valid
    `Cf-Access-Jwt-Assertion` (RS256, team keys, `iss`, `aud` = `CF_ACCESS_AUD`, `exp`/`nbf`) is required.
    No Basic Auth in this mode. Missing `CF_ACCESS_TEAM_DOMAIN`/`CF_ACCESS_AUD` → 503 (fail closed).
  - **Basic Auth** (`ADMIN_HOST` unset: local dev, break-glass): `adminAuthFailure`, which fails closed
    when credentials are unset, the password is a placeholder, or it is under 16 characters.
  CMS config and editor components are
  served from the route, not `public/`, so they can't bypass auth. Sveltia's GitHub sign-in uses our
  own Cloudflare Worker (`sveltia-cms-auth`, `base_url` in the route's `ADMIN_CONFIG_YML`; its
  `ALLOWED_DOMAINS` must list the admin host). The Sveltia script is pinned with SRI.
  When bumping it, update the `integrity` hash.
- Security headers live in `next.config.mjs` (HSTS, `X-Frame-Options: DENY`, nosniff, Referrer- and
  Permissions-Policy, no `X-Powered-By`). Public CSP is enforced in production and report-only in dev;
  it uses Next's nonce-free static rendering policy. `/admin` is excluded from the public CSP.
- External links: `target="_blank" rel="noopener noreferrer"`.
- Cloudflare changes go through `infra/` PRs, not the dashboard (weekly drift check). Never commit
  state, `*.tfvars` or tokens; private emails are `sensitive` variables.
- Never commit `.env*` (only `.env.example`), private ICS URLs or files, or personal data such as the
  phone number. Don't log secrets or calendar contents.
- Keep `next` patched: run `bun audit` when touching dependencies.

## Code style

- TypeScript strict. Interfaces for props and data models, union types for string states,
  `import type` for types, named imports. Group imports: React/Next → third-party → local.
- 2-space indent. JSDoc on exported functions. Inline comments only for non-obvious logic.
- Pages are server components. Interactive chrome and widgets are `"use client"` components.
  `useLayoutEffect` for DOM mutations that would flicker. Pure state initializers.
- Validation returns discriminated unions (`{ valid: true; … } | { valid: false }`). Invalid data
  → `console.warn` + graceful fallback, never a crash.
- Accessibility: semantic landmarks, `aria-label` on icon-only buttons, `aria-current` in nav, visible
  focus, keyboard parity for every pointer interaction, decorative art `aria-hidden`.

## Verifying UI changes

Unit tests don't cover layout. For visual work, build, run `PORT=3999 bun run start`, and check in a
real browser (or headless Chrome via Playwright) at **1440×900 and 375×812**, **day and night**, plus
reduced motion. The landing glide, scenery mode and Home behaviour need interaction, not just
screenshots. Stop only the server you started (by port). Don't kill other `next` processes.

## Docs

- `docs/specs/`: current design specs. `docs/howto/`: guides. `docs/changelogs/`: dated user-facing
  change notes (compact list). `docs/archive/`: history (including the XP Hills task handoffs).
- Keep README links pointing at the active docs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
