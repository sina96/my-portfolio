import Link from "next/link";
import { BLOG_TAGS, tagPath } from "@/app/(site)/data/blogTags";
import type { BlogPost } from "@/app/(site)/types/blog";
import { SITE_EMAIL, SITE_URL } from "@/lib/site";
import { CopyLink } from "../../components/CopyLink";

type PostLink = Pick<BlogPost, "slug" | "title">;

interface ArticleActionsProps {
  post: PostLink & Pick<BlogPost, "tags">;
  older?: PostLink;
  newer?: PostLink;
}

/** What to do after reading: reply, share, or read something else. */
export function ArticleActions({ post, older, newer }: Readonly<ArticleActionsProps>) {
  const { slug, title, tags } = post;

  return (
    <div className="site-article-actions">
      {tags.length > 0 && (
        <nav className="site-tags" aria-label="Tags">
          {tags.map((tag) => <Link key={tag} href={tagPath(tag)}>{BLOG_TAGS[tag]}</Link>)}
        </nav>
      )}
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
