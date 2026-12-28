import { getAllNotes } from "@/app/(site)/data/notes";
import { rssResponse } from "@/lib/rss";
import { NOTES_FEED, NOTES_LINE } from "@/lib/site";
import { noteFeedItem } from "../noteFeedItem";

export const dynamic = "force-static";

export function GET(): Response {
  return rssResponse({
    title: NOTES_FEED.title, path: "/notes", feedPath: NOTES_FEED.url, description: NOTES_LINE,
    items: getAllNotes().map(noteFeedItem),
  });
}
