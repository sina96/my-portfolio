import { SITE_NAME, SITE_URL } from "./site";
import { absolutizeUrls, escapeXml, xmlCdata } from "./xml";

export interface FeedItem {
  title: string;
  /** Path on this site. The full address is also the item's permanent ID. */
  path: string;
  description: string;
  html: string;
  date: string;
  categories?: readonly string[];
}

interface Feed {
  title: string;
  /** Path of the page the feed belongs to; "" is the homepage. */
  path: string;
  feedPath: string;
  description: string;
  items: readonly FeedItem[];
}

function formatRssDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toUTCString();
}

/** Plain text for a title or description. Some readers decode twice, and character codes survive that (W3C feed advice). */
function feedText(value: string): string {
  return escapeXml(value).replaceAll("&amp;", "&#x26;").replaceAll("&lt;", "&#x3C;");
}

/** Build an RSS 2.0 document. Items must be sorted newest first. */
export function buildRss({ title, path, feedPath, description, items }: Feed): string {
  const lastBuildDate = items[0] ? formatRssDate(items[0].date) : new Date().toUTCString();
  const entries = items
    .map((item) => {
      const url = `${SITE_URL}${item.path}`;
      return `    <item>
      <title>${feedText(item.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <description>${feedText(item.description)}</description>
${(item.categories ?? []).map((name) => `      <category>${escapeXml(name)}</category>\n`).join("")}      <dc:creator>${escapeXml(SITE_NAME)}</dc:creator>
      <content:encoded>${xmlCdata(absolutizeUrls(item.html, url))}</content:encoded>
      <pubDate>${formatRssDate(item.date)}</pubDate>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${feedText(title)}</title>
    <link>${SITE_URL}${path}</link>
    <description>${feedText(description)}</description>
    <language>en</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${SITE_URL}${feedPath}" rel="self" type="application/rss+xml"/>
${entries}
  </channel>
</rss>`;
}

export function rssResponse(feed: Feed): Response {
  return new Response(buildRss(feed), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
