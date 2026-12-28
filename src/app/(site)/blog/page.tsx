import type { Metadata } from "next";
import Link from "next/link";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts, groupBlogYears } from "@/app/(site)/data/blogPosts";
import { siteAlternates } from "@/lib/site";
import { FeedLink } from "../components/FeedLink";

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
        <FeedLink href="/feed.xml" label="RSS feed" />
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
