"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { markBlogRead } from "@/app/(main)/blog/mailState";
import type { BlogPost } from "@/app/(main)/types/blog";
import { SITE_EMAIL, SITE_URL } from "@/lib/site";

type PostLink = Pick<BlogPost, "slug" | "title">;

interface ArticleActionsProps {
  post: PostLink;
  older?: PostLink;
  newer?: PostLink;
}

/** What to do after reading: reply, share, or read something else. */
export function ArticleActions({ post, older, newer }: Readonly<ArticleActionsProps>) {
  const { slug, title } = post;
  const [feedback, setFeedback] = useState("");

  // The inbox still shows read marks until it is replaced.
  useEffect(() => markBlogRead(slug), [slug]);
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}/blog/${slug}`);
      setFeedback("link copied");
    } catch {
      setFeedback("couldn’t copy link");
    }
  }

  return (
    <div className="site-article-actions">
      <div className="site-article-share">
        <a href={`mailto:${SITE_EMAIL}?subject=${encodeURIComponent(`Re: ${title}`)}`}>Reply by email</a>
        <button type="button" className="site-text-button" onClick={() => void copyLink()}>Copy link</button>
        <span role="status">{feedback}</span>
      </div>
      <nav aria-label="More writing">
        <ul>
          {newer && <li><Link href={`/blog/${newer.slug}`}>{`Newer: ${newer.title}`}</Link></li>}
          {older && <li><Link href={`/blog/${older.slug}`}>{`Older: ${older.title}`}</Link></li>}
          <li><Link href="/blog">All writing</Link></li>
          <li><a href="/feed.xml">RSS</a></li>
        </ul>
      </nav>
    </div>
  );
}
