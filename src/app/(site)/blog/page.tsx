import type { Metadata } from "next";
import Link from "next/link";
import { BlogDate } from "@/app/(main)/components/BlogDate";
import { getAllBlogPosts, groupBlogYears } from "@/app/(main)/data/blogPosts";
import { siteAlternates } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description: "Browse all posts by Sina Bastani.",
  alternates: siteAlternates("/blog"),
};

export default function BlogPage() {
  const years = groupBlogYears(getAllBlogPosts());

  return (
    <main id="main" className="site-main site-archive" tabIndex={-1}>
      <div className="site-title-row">
        <h1>Blog</h1>
        <a href="/feed.xml" aria-label="RSS feed" title="RSS feed">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="3.5" cy="12.5" r="1.8" fill="currentColor" />
            <path fill="none" stroke="currentColor" strokeWidth="2.2" d="M1.7 6.9a7.4 7.4 0 0 1 7.4 7.4M1.7 2.3a12 12 0 0 1 12 12" />
          </svg>
        </a>
      </div>
      <p className="site-lede">Opinions, mostly on software and AI.</p>
      {years.length === 0 && <p>There are no posts yet.</p>}
      {years.map(({ year, posts }) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h2 id={`year-${year}`}>{year}</h2>
          <ul>
            {posts.map(({ slug, title, date, excerpt }) => (
              <li key={slug}>
                <BlogDate date={date} className="site-date" hideYear />
                <div>
                  <Link href={`/blog/${slug}`}>{title}</Link>
                  <p>{excerpt}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
