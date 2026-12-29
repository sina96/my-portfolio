# AGENTS.md

Guidance for coding agents working on this repo: Sina Bastani's personal site. It's a Next.js App Router site with a blog,
notes, a CV page, a contact page and a password-protected Sveltia CMS. The design is quiet and editorial, under
a strip of procedural pixel-art hills.

**Read before UI work:** [`docs/specs/editorial/SPEC.md`](docs/specs/editorial/SPEC.md) is the source of
truth for the design and behaviour. Keep it in sync when you change behaviour.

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
Run all four before calling a task done. Renovate (`renovate.json`) groups small updates into one PR on Mondays,
with Cloudflare changes and nested packages in their own. Majors, `openpgp` and the Node range are left out.

## Project map

```
src/
  proxy.ts                    # Next 16 "middleware": /admin access check + 308s for legacy /?tab=
  lib/
    site.ts                   # SITE_URL, social links, CONTACT_URL, SITE_ROLE_LINE, SITE_NOW (homepage "Now"; change SITE_NOW_UPDATED with it)
    theme.ts                  # theme store (useSyncExternalStore) used by useTheme()
    adminAccess.ts            # /admin gate: Cloudflare Access JWT on ADMIN_HOST, Basic Auth fallback
    cfAccess.ts               # Cloudflare Access JWT verification (Web Crypto, cached team keys)
    basicAuth.ts              # constant-time admin credential check
    PageSpeed.tsx             # Vercel Speed Insights, left out of tabs that opened on /pgp
    jsonLd.tsx, shareImage.tsx, pageMetadata.ts (title, canonical and link previews; use it on every page but posts), fonts/ (Charis, only for those pictures), xml.ts, rss.ts (buildRss, shared by both feeds)
  app/
    layout.tsx                # root: font, pre-paint theme script, all CSS imports except anita's
    not-found.tsx             # editorial 404 with pixel Sina
    sitemap.ts, robots.ts, opengraph-image.tsx, feed.xml/route.ts, cv.pdf/route.ts, cv.md/route.ts, pgp.asc/route.ts
    admin/[[...path]]/route.ts# Sveltia CMS (HTML, config, editor components) behind adminAccessFailure
    anita/                    # private page, Tailwind, must stay visually unchanged
    (site)/                   # every public page except /anita
      layout.tsx, siteNav.ts, frame.css   # hill strip, navigation, footer; `.site-` styles and tokens
      components/             # HillStrip (canvas) + hillStripCanvas, SiteNav, SiteFooter, SkipLink, IconLinks, PixelSina (clickable mascot) + pixelSinaArt, PixelGlyph (16x16 icons), BlogDate, CopyLink, FeedLink, HashHistory, useFeedback
      page.tsx, home.ts       # homepage: introduction, three newest posts, Now (draft copy)
      cv/                     # page, CVActions, cvPage.ts (draft copy, projects and personal links)
      contact/                # page, with a plain link to /pgp
      pgp/                    # page, PgpTool (client), pgp.ts (encrypt, check a signature), CopyKey, pgp.css
      system/                 # page, SystemTabs, NetworkDiagram, system.css
      notes/                  # page, feed.xml/route.ts, noteFeedItem.ts
      blog/page.tsx, BlogArchive.tsx, tags/[tag]/page.tsx   # Blog: posts by year, all or by tag
      blog/[slug]/            # article page, ArticleActions, articleHtml, imageSize, share image
      blog/article.css        # article typography and code colours (`.blog-post-content`), also used by notes
      hooks/, types/          # useTheme; blog and note types
      utils/                  # hillScene.ts (pure, seeded generator), sanitizeHtml.ts
      data/                   # content.ts (files, frontmatter, dates) and markdown.ts, both shared by posts and notes; blogPosts.ts, blogTags.ts, notes.ts, noteTypes.ts, pgpKey.ts, cv.ts, system.ts (server-side data)
  content/blog/*.md           # posts (CMS writes here)
  content/notes/*.md          # notes (CMS writes here)
  content/pgp/                # public-key.asc, the only copy of Sina's public key
  content/cv/                 # sina-cv.md (source) + sina-cv-pdf.pdf
tests/                        # content, blogTags, notes, pgp, pgpTool (happy-dom), article, cv, hillScene, theme, basicAuth, cfAccess, system
docs/specs/editorial/         # SPEC.md (current design)
docs/howto/, docs/changelogs/ # how-tos, dated change notes
infra/                        # OpenTofu: Cloudflare DNS, email, TLS, Access (state in R2; CI: .github/workflows/infra.yml)
```

## Invariants and gotchas

`data/system.ts` mirrors `infra/` and `next.config.mjs`; `tests/system.test.ts` fails when they differ: update both in the same PR.

These cost time during the redesign. Don't regress them.

**Hill scene and pixel art**
- Generators are pure and seeded (`mulberry(1987)`). The determinism tests in `tests/` must keep passing.
  If you change output on purpose, update them.
- Theme comes from `data-theme`, never `prefers-color-scheme` directly. Motion uses `steps()`, and
  everything is off under `prefers-reduced-motion`.

**Styling**
- `layout.tsx` imports all CSS once, in a fixed order: `article.css`, `frame.css`, `system.css`, `pgp.css`. `/anita` has its own Tailwind in
  `anita/anita.css`; `postcss.config.mjs` limits it to that page. After changing CSS loading or that config, confirm `/anita` is
  pixel-identical through all its steps (its pictures are animated, so compare computed styles too).
- Use the tokens at the top of `frame.css` (`--paper`, `--ink`, `--muted`, `--link`, `--line`, `--code`, `--button`,
  `--button-ink`, `--mono`) and the `.site-` prefix. Keep AA contrast in both themes.
- Links and buttons keep a tap area of at least 44x44px; rows may wrap at 320px.
- `<html>` has `data-scroll-behavior="smooth"` because `/anita` scrolls smoothly. Keep it, or Next warns on route changes.

**Frame and navigation**
- Text sizes and breakpoints use `rem`, so the site follows the browser's text size. Icons and art stay in `px`.
- No windows, cards or dashboard styling. Pixel illustrations only.
- Don't use plain `<a href="#section">` links. The browser adds a history entry that Next.js ignores, so Back then
  changes the address but not the page. Use `next/link`, or move focus like `SkipLink`. `HashHistory` in the layout repairs
  entries made from the address bar.
- `SITE_NAV` lists only pages that exist.
- `/` is taller at the top (`:has(.site-home)`) and the only page where a theme change plays the ten-frame sunset. `HillStrip` sets
  `data-theme-ready` when it can, and finishes a running one before another page is painted.
- During a sunset `data-theme` changes halfway, but `data-theme-target` has the chosen theme from the start. Labels
  that describe the choice, like the toggle, follow the target.
- `/system` is "About this website" in the footer and "Sina’s website" as its title. Its tab ids are its public hash links (`general` is labelled Overview). Each tab replaces the history entry, so Back leaves the page.
- `(site)/layout.tsx` imports `PixelSina` without using it, so the frame and the 404 share one bundle. Remove it and most pages load 10 kB twice.
- The generator returns only the rows a strip shows, cropped at the crest. Its unused `rng()` calls are deliberate: without them the
  glints move. `HillStrip` pauses off screen, in hidden tabs and under reduced motion.

**Hydration and theme**
- The inline pre-paint script in `layout.tsx` sets `data-theme` before paint. Don't read localStorage
  in render. Use `useTheme()` in client components and `[data-theme]` selectors in CSS.
- Render clocks and other time- or storage-dependent UI after mount only. Wrap all storage access in try/catch.

## Content

**Blog** (`src/content/blog/*.md`, loader `data/blogPosts.ts`)
- Frontmatter: `title`, `date` (`YYYY-MM-DD`), `excerpt` required, optional `tags` and `hidden: true`. Posts with an
  invalid date or `hidden: true` are excluded everywhere, and so is any `hidden` value that isn't a boolean (lists, routes, static params, RSS, sitemap).
- Rendering goes through `renderMarkdown()` (`data/markdown.ts`): sanitized HTML, highlight.js, tables wrapped in
  `.blog-table-scroll`, CMS spacer markers. Keep typography scoped to `.blog-post-content` (`article.css`).
- `decorateArticleHtml()` adds focusable code and tables, full-size image links and image dimensions **after**
  sanitizing, on the page only. Don't allow those attributes in author content; RSS keeps the plain HTML.
- Posts sort by date, then slug, so same-day posts have a stable order for older/newer links.
- Tags come from `BLOG_TAGS` in `data/blogTags.ts` and the CMS config lists the same ones. An unknown one is skipped with a warning.
  `/blog` and `/blog/tags/<tag>` share `BlogArchive`; tags without a public post have no link and no page. On a post they sit after the article.
- Posts and the `/blog` archive are static (`generateStaticParams`, `dynamicParams = false`) and need no
  JavaScript. `groupBlogYears()` groups published dates into years. RSS stays static.
- Visitors of the old site may still have `blog-read` and `xp:path:*` in their browser storage. Nothing reads them; leave them alone.
- Authoring and CMS guide: `docs/howto/ADDING_BLOG_POSTS.md`. Uploaded images go to `public/images/blog/`.

**Notes** (`src/content/notes/*.md`, loader `data/notes.ts`)
- Frontmatter: `title`, `date`, `type` (`read`, `watch`, `learned`, `liked`, `thought`, `tool` or `wish`), optional `url` (http(s); required for
  `read` and `watch`) and `hidden`. `learned` and `thought` need text, `liked`, `tool` and `wish` need one of the two. A note with a mistake is skipped with a warning and never fails the build.
- The permalink and the feed ID are `/notes#<filename>`, so never rename a published file. A new title changes nothing.
- `/notes` and `/notes/feed.xml` read `getAllNotes()`. `/feed.xml` has blog posts only. Notes are not on the homepage.
- The types come from `NOTE_LABELS` in `data/noteTypes.ts`, also in the CMS config. A `preSave` hook in the admin
  route repeats the link and text rules, so the CMS refuses an incomplete note. Guide: `docs/howto/ADDING_NOTES.md`.

**CV** (`/cv`)
- The page has its own short copy in `(site)/cv/cvPage.ts`: introduction, latest experience (one client), personal projects and
  "Off the clock". It never shows the whole CV; that is what `/cv.pdf` and `/cv.md` are for. When a job changes, update the page
  copy, the CV source and the PDF. Say who the employer is and who the client is.
- Source: `src/content/cv/sina-cv.md` (OhMyCV frontmatter: name, role, links). `data/cv.ts` turns it into copy-safe Markdown.
  `/cv.md` serves that Markdown, and "Copy Markdown" fetches the same address.
- **Phone numbers must never reach the web page or the public Markdown** (tests cover this). The PDF
  (`/cv.pdf`) is served unchanged. HTML comments are removed from the Markdown.

## Security rules

- HTML from Markdown/CMS goes through `sanitizeHtml()` before `dangerouslySetInnerHTML`. No exceptions.
- Never call `gray-matter` without `refuseJavaScript` (`data/content.ts`): on its own it runs `---js` frontmatter as code.
- Validate slugs (`/^[a-zA-Z0-9_~-]+$/`; the CMS keeps `~` from titles) and verify resolved paths stay inside their directory (blog
  and notes loader).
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
- `/pgp` handles private text. It has its own CSP in `next.config.mjs` (this site only), and `PageSpeed` leaves Vercel's script out of a tab
  that opened there. A CSP and loaded scripts belong to the page load, so link to it with a plain `<a>`, never `next/link`. Nothing typed may reach
  the address, storage, logs or error messages. `openpgp` has an exact version and loads only when the tool is used.
- Never add, ask for or read a private PGP key. Guide: `docs/howto/ENCRYPTED_MESSAGES.md`. `.github/workflows/key-reminder.yml` opens an issue before the public key expires.
- External links: `target="_blank" rel="noopener noreferrer"`.
- Cloudflare changes go through `infra/` PRs, not the dashboard (weekly drift check). Never commit
  state, `*.tfvars` or tokens; private emails are `sensitive` variables.
- Never commit `.env*` (only `.env.example`), private ICS URLs or files, or personal data such as the
  phone number. Don't log secrets or calendar contents.
- Keep `next` patched: run `bun audit` when touching dependencies.
- `bun update` leaves nested packages alone. To refresh those, resolve `package.json` without a lockfile in a scratch folder with
  `bun install --minimum-release-age=604800` (skips versions younger than a week), copy the new `bun.lock` back and run every check.
  `overrides` in `package.json` hold exact versions, so raise `postcss` and `yaml` there too. Keep `openpgp` at 6.3.2; later versions add a dependency.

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
reduced motion. The sunset, tabs, hash links and Back need interaction, not just
screenshots. Stop only the server you started (by port). Don't kill other `next` processes.

## Docs

- `docs/specs/`: current design specs. `docs/howto/`: guides. `docs/changelogs/`: dated user-facing
  change notes (compact list). Old plans and specs are deleted once they are done; git history keeps them.
- Keep README links pointing at the active docs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
