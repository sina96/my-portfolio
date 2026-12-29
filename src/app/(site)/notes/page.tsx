import type { Metadata } from "next";
import Link from "next/link";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllNotes, notePath } from "@/app/(site)/data/notes";
import { NOTE_LABELS } from "@/app/(site)/data/noteTypes";
import { pageMetadata } from "@/lib/pageMetadata";
import { NOTES_FEED, NOTES_LINE, RSS_ALTERNATE, SITE_URL } from "@/lib/site";
import { CopyLink } from "../components/CopyLink";
import { FeedLink } from "../components/FeedLink";

export const metadata: Metadata = {
  ...pageMetadata({ title: "Notes", description: "Short notes by Sina Bastani: things learned, links worth sharing and thoughts.", path: "/notes" }),
  alternates: { canonical: "/notes", types: { "application/rss+xml": [NOTES_FEED, ...RSS_ALTERNATE["application/rss+xml"]] } },
};

export default function NotesPage() {
  const notes = getAllNotes();

  return (
    <main id="main" className="site-main site-notes" tabIndex={-1}>
      <div className="site-title-row">
        <h1>Notes</h1>
        <FeedLink href={NOTES_FEED.url} label="RSS feed for notes" />
      </div>
      <p className="site-lede">{notes.length ? NOTES_LINE : "There are no notes yet."}</p>
      {notes.map(({ slug, title, date, type, url, html }) => (
        <article key={slug} id={slug} className="site-note" aria-labelledby={`${slug}:title`}>
          <Link className="site-note-date" href={notePath(slug)} aria-label={`Permalink to ${title}`}>
            <BlogDate date={date} />
          </Link>
          <div>
            {/* A filename can't contain a colon, so this never equals another note's id. */}
            <h2 id={`${slug}:title`}>{title}</h2>
            <p className="site-note-type">{NOTE_LABELS[type]}</p>
            {html && <div className="blog-post-content" dangerouslySetInnerHTML={{ __html: html }} />}
            <div className="site-note-actions">
              {url && <a href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname.replace(/^www\./, "")}</a>}
              <CopyLink url={`${SITE_URL}${notePath(slug)}`} about={title} />
            </div>
          </div>
        </article>
      ))}
    </main>
  );
}
