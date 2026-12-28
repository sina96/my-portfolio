import Link from "next/link";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts, groupBlogYears } from "@/app/(site)/data/blogPosts";
import { BLOG_TAGS, tagPath, usedTags } from "@/app/(site)/data/blogTags";
import type { BlogTag } from "@/app/(site)/data/blogTags";
import { FeedLink } from "../components/FeedLink";

/** Posts by year: all of them, or those with one tag. */
export function BlogArchive({ tag }: Readonly<{ tag?: BlogTag }>) {
  const posts = getAllBlogPosts();
  const tags = usedTags(posts);
  const years = groupBlogYears(tag ? posts.filter((post) => post.tags.includes(tag)) : posts);

  return (
    <main id="main" className="site-main site-archive" tabIndex={-1}>
      <div className="site-title-row">
        <h1>{tag ? `Blog: ${BLOG_TAGS[tag]}` : "Blog"}</h1>
        <FeedLink href="/feed.xml" label="RSS feed" />
      </div>
      <p className="site-lede">Opinions, mostly on software and AI.</p>
      {tags.length > 0 && (
        <nav className="site-tags" aria-label="Tags">
          <Link href="/blog" aria-current={tag ? undefined : "page"}>All</Link>
          {tags.map((name) => <Link key={name} href={tagPath(name)} aria-current={name === tag ? "page" : undefined}>{BLOG_TAGS[name]}</Link>)}
        </nav>
      )}
      {years.length === 0 && <p>There are no posts yet.</p>}
      {years.map(({ year, posts: entries }) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h2 id={`year-${year}`}>{year}</h2>
          <ul>
            {entries.map(({ slug, title, date, excerpt }) => (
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
