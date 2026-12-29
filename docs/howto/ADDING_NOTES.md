# Adding notes

A note is something short: a thing you learned, a link worth sharing, or a thought. All notes are on `/notes`, newest first.

## In the CMS

1. Open `/admin/`, choose **Notes**, then create a new one.
2. Fill in a title, and a sentence or two about it. The type is already "Read" and the date is today.
3. Add the link. Only "Read" and "Watch" need one.
4. Save. If the link or text is missing, the CMS says so and saves nothing. The note is public after the deployment.

| Type | Shown as | Needs |
| --- | --- | --- |
| `read` | Read | A link; text is optional |
| `watch` | Watch | A link; text is optional |
| `learned` | Learned | Text; a link is optional |
| `liked` | Liked | A link, text, or both |
| `thought` | Thought | Text; a link is optional |
| `tool` | Tool | A link, text, or both. Something you use |
| `wish` | Wishlist | A link, text, or both. Something you want |

Turn on **Hidden** to save a note without publishing it.

## As a file

`src/content/notes/2026-12-14-git-worktrees.md`:

```markdown
---
title: Git worktrees share a stash
date: 2026-12-14
type: learned
url: https://git-scm.com/docs/git-worktree
---

I can switch worktrees and still see the same `git stash list`.
```

- The filename may have letters, numbers, hyphens, underscores and `~`. It becomes the permanent link: `/notes#2026-12-14-git-worktrees`.
- **Don't rename the file after publishing.** Old links would stop working and feed readers would show the note again. Changing the title is fine.
- `url` must start with `http://` or `https://`.
- A note with a mistake is left out, and the build log says why: `[Notes] Skipped my-note.md: "read" needs a "url"`.

## Where notes appear

`/notes` and its feed `/notes/feed.xml`. The main feed, `/feed.xml`, has blog posts only.
