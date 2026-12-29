import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { JsonLd } from "@/lib/jsonLd";
import { SITE_NAME, SITE_URL, siteAlternates } from "@/lib/site";
import { BlogDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts, getBlogNeighbours } from "@/app/(site)/data/blogPosts";
import { renderMarkdown } from "@/app/(site)/data/markdown";
import { ArticleActions } from "./ArticleActions";
import { decorateArticleHtml } from "./articleHtml";
import { blogImageSize } from "./imageSize";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// The metadata and the page share one read of the folder.
const getPosts = cache(getAllBlogPosts);

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllBlogPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPosts().find((entry) => entry.slug === slug);
  if (!post) notFound();

  return {
    title: post.title,
    description: post.excerpt,
    alternates: siteAlternates(`/blog/${post.slug}`),
    openGraph: {
      type: "article",
      url: `/blog/${post.slug}`,
      title: post.title,
      description: post.excerpt,
      publishedTime: `${post.date}T00:00:00.000Z`,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const posts = getPosts();
  const post = posts.find((entry) => entry.slug === slug);
  if (!post) notFound();
  const { older, newer } = getBlogNeighbours(posts, slug);

  return (
    <>
      <JsonLd value={{
        "@context": "https://schema.org", "@type": "BlogPosting",
        headline: post.title, description: post.excerpt, datePublished: post.date,
        url: `${SITE_URL}/blog/${post.slug}`,
        author: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
      }} />
      <main id="main" className="site-main site-article" tabIndex={-1}>
        <article>
          <h1>{post.title}</h1>
          <p className="site-article-date"><BlogDate date={post.date} /></p>
          <div className="blog-post-content" dangerouslySetInnerHTML={{ __html: decorateArticleHtml(renderMarkdown(post.markdown), blogImageSize) }} />
        </article>
        <ArticleActions key={slug} post={post} older={older} newer={newer} />
      </main>
    </>
  );
}
