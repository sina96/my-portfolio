import { notePath } from "@/app/(site)/data/notes";
import { NOTE_LABELS } from "@/app/(site)/data/noteTypes";
import type { Note } from "@/app/(site)/types/note";
import type { FeedItem } from "@/lib/rss";
import { escapeXml, htmlToText } from "@/lib/xml";

/** A note as a feed item, with its source as a last line. */
export function noteFeedItem({ slug, title, date, type, url, html }: Note): FeedItem {
  const text = htmlToText(html);
  return {
    title, date,
    path: notePath(slug),
    description: text ? `${NOTE_LABELS[type]}: ${text}` : NOTE_LABELS[type],
    html: url ? `${html}<p><a href="${escapeXml(url)}">${escapeXml(url)}</a></p>` : html,
  };
}
