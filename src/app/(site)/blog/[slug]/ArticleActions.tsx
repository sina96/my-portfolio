import Link from "next/link";
import type { BlogPost } from "@/app/(main)/types/blog";
import { SITE_EMAIL, SITE_URL } from "@/lib/site";
import { CopyLink } from "../../components/CopyLink";

type PostLink = Pick<BlogPost, "slug" | "title">;

interface ArticleActionsProps {
  post: PostLink;
  older?: PostLink;
  newer?: PostLink;
}

/** What to do after reading: reply, share, or read something else. */
export function ArticleActions({ post, older, newer }: Readonly<ArticleActionsProps>) {
  const { slug, title } = post;

  return (
    <div className="site-article-actions">
      <div className="site-article-share">
        <a href={`mailto:${SITE_EMAIL}?subject=${encodeURIComponent(`Re: ${title}`)}`}>Reply by email</a>
        <CopyLink url={`${SITE_URL}/blog/${slug}`} />
      </div>
      <nav aria-label="More posts">
        <ul>
          {newer && <li><Link href={`/blog/${newer.slug}`}>{`Newer: ${newer.title}`}</Link></li>}
          {older && <li><Link href={`/blog/${older.slug}`}>{`Older: ${older.title}`}</Link></li>}
          <li><Link href="/blog">All posts</Link></li>
          <li><a href="/feed.xml">RSS</a></li>
        </ul>
      </nav>
    </div>
  );
}
