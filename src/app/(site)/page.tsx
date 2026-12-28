import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts } from "@/app/(site)/data/blogPosts";
import { getAllNotes, NOTE_LABELS, notePath } from "@/app/(site)/data/notes";
import { JsonLd } from "@/lib/jsonLd";
import { SHARE_IMAGE_SIZE } from "@/lib/shareImage";
import { CONTACT_URL, NOTES_LINE, SITE_DESCRIPTION, SITE_NAME, SITE_ROLE_LINE, SITE_TAGLINE, SITE_URL, SOCIAL_LINKS, siteAlternates } from "@/lib/site";
import { PixelSina } from "./components/PixelSina";
import { HOME_GREETINGS, HOME_INTRO, PROJECTS } from "./home";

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

export default function HomePage() {
  const posts = getAllBlogPosts();
  const latest = posts.at(0);
  const latestNote = getAllNotes().at(0);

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
              <Link href="/about">About me</Link>
              <Link href="/#projects">Projects</Link>
            </div>
          </div>
        </section>
        <div className="site-doors">
          {latest && <section aria-labelledby="blog">
            <h2 id="blog">Blog</h2>
            <p className="site-lede">Opinions, mostly on software and AI.</p>
            <div className="site-latest">
              <Link href={`/blog/${latest.slug}`}>{latest.title}</Link>
              <p>Latest, <BlogDate date={latest.date} className="site-date" /></p>
            </div>
            <Link className="site-more" href="/blog">{posts.length === 1 ? "The blog" : `All ${posts.length} posts`}</Link>
          </section>}
          {latestNote && <section aria-labelledby="notes">
            <h2 id="notes">Notes</h2>
            <p className="site-lede">{NOTES_LINE}</p>
            <div className="site-latest">
              <Link href={notePath(latestNote.slug)}>{latestNote.title}</Link>
              <p>{NOTE_LABELS[latestNote.type]}, <BlogDate date={latestNote.date} className="site-date" /></p>
            </div>
            <Link className="site-more" href="/notes">All notes</Link>
          </section>}
        </div>
        <section id="projects" aria-labelledby="projects-title">
          <h2 id="projects-title">Projects</h2>
          <ul className="site-projects">
            {PROJECTS.map(({ name, text, image, alt, href, linkLabel }) => (
              <li key={name}>
                <Image src={image} alt={alt} sizes="(width < 760px) 100vw, 330px" />
                <h3>{name}</h3>
                <p>{text}</p>
                {href.startsWith("/")
                  ? <Link href={href}>{linkLabel}</Link>
                  : <a href={href} target="_blank" rel="noopener noreferrer">{linkLabel}</a>}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
