import type { Metadata } from "next";
import Link from "next/link";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts } from "@/app/(site)/data/blogPosts";
import { JsonLd } from "@/lib/jsonLd";
import { SHARE_IMAGE_SIZE } from "@/lib/shareImage";
import { CONTACT_URL, currentNow, SITE_DESCRIPTION, SITE_NAME, SITE_NOW_UPDATED, SITE_ROLE_LINE, SITE_TAGLINE, SITE_URL, SOCIAL_LINKS, siteAlternates } from "@/lib/site";
import { PixelSina } from "./components/PixelSina";
import { HOME_GREETINGS, HOME_INTRO } from "./home";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
  alternates: siteAlternates("/"),
  // Only the homepage sets og:url to the site root; other routes keep their own. A page-level openGraph
  // replaces the root one (including the file-based image), so the share image is listed again here.
  openGraph: {
    type: "website",
    url: "/",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    images: [{ url: "/opengraph-image", ...SHARE_IMAGE_SIZE, type: "image/png", alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
  },
};

const NOW_MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${SITE_NOW_UPDATED}-01`));

export default function HomePage() {
  const posts = getAllBlogPosts();
  const latest = posts.slice(0, 3);
  const now = currentNow();

  return (
    <>
      <JsonLd value={{
        "@context": "https://schema.org", "@type": "Person",
        name: SITE_NAME, url: SITE_URL, description: SITE_DESCRIPTION, sameAs: Object.values(SOCIAL_LINKS),
      }} />
      <main id="main" className="site-main site-home" tabIndex={-1}>
        <section className="site-hello" aria-labelledby="name">
          <div className="site-portrait"><PixelSina greetings={HOME_GREETINGS} /></div>
          <div className="site-hello-name">
            <h1 id="name">{SITE_NAME}</h1>
            <p className="site-lede">{SITE_ROLE_LINE}</p>
          </div>
          <div className="site-hello-text">
            <p className="site-intro">{HOME_INTRO}</p>
            <p className="site-quip">{SITE_TAGLINE}</p>
            <div className="site-actions">
              <a className="site-button site-button-main" href={CONTACT_URL}>Email me</a>
              <Link href="/cv">My CV</Link>
              <Link href="/cv#projects">Projects</Link>
            </div>
          </div>
        </section>
        {(latest.length > 0 || now.length > 0) && <div className="site-doors">
          {latest.length > 0 && <section aria-labelledby="posts">
            <h2 id="posts">Latest posts</h2>
            <ul className="site-latest">
              {latest.map(({ slug, title, date }) => (
                <li key={slug}>
                  <Link href={`/blog/${slug}`}>{title}</Link>
                  <BlogDate date={date} className="site-date" />
                </li>
              ))}
            </ul>
            <Link className="site-more" href="/blog">{posts.length > latest.length ? `All ${posts.length} posts` : "The blog"}</Link>
          </section>}
          {now.length > 0 && <section aria-labelledby="now">
            <h2 id="now">Now</h2>
            <dl className="site-now">{now.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            <p className="site-now-updated">Updated <time dateTime={SITE_NOW_UPDATED}>{NOW_MONTH}</time></p>
          </section>}
        </div>}
      </main>
    </>
  );
}
