export const SITE_URL = "https://sinabastani.dev";
export const SITE_NAME = "Sina Bastani";
export const SITE_DESCRIPTION = "Software developer focused on backend systems, cloud migration, and modern delivery.";
export const SITE_TAGLINE = "printers are not the only bottlenecks we have at the office anymore.";
export const SITE_ROLE_LINE = "Developer (human) · Stockholm";
export const SITE_NOW: ReadonlyArray<{ label: string; value: string }> = [
  { label: "building", value: "cooking up with agents in Rex" },
  { label: "reading", value: "Throne of Glass series" },
  { label: "listening to", value: "lots of tech podcasts" },
  { label: "using", value: "" },
  { label: "based in", value: "Stockholm" },
];
/** Month of the last change to SITE_NOW, as YYYY-MM. */
export const SITE_NOW_UPDATED = "2026-12";
/** What Sina is up to now, without the entries that have no value. */
export function currentNow(entries: typeof SITE_NOW = SITE_NOW) {
  return entries.filter(({ value }) => value.trim());
}
export const SITE_EMAIL = "contact@sinabastani.dev";
export const SITE_CONTACT_LINE = "Fun project ideas? AI psychosis? Need a rant buddy? I’ll reply in a day or two.";
export const CONTACT_URL = `mailto:${SITE_EMAIL}?subject=Contact%20Request&body=Hello!`;

export const RSS_ALTERNATE = {
  "application/rss+xml": [{ url: "/feed.xml", title: `${SITE_NAME} - Blog` }],
};

export const NOTES_FEED = { url: "/notes/feed.xml", title: `${SITE_NAME} - Notes` };
/** Draft copy. */
export const NOTES_LINE = "Short things I learned, liked or thought.";

/** Pairs a page canonical with the site-wide RSS discovery link. */
export function siteAlternates(canonical: string) {
  return { canonical, types: RSS_ALTERNATE };
}

export const SOCIAL_LINKS = {
  linkedin: "https://www.linkedin.com/in/sina-bastani",
  github: "https://github.com/sina96",
  instagram: "https://www.instagram.com/sinabastanii",
  letterboxd: "https://boxd.it/2YAg9",
  spotify: "https://open.spotify.com/user/11183243899",
} as const;
