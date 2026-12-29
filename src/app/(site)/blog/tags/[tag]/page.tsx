import type { Metadata } from "next";
import { getAllBlogPosts } from "@/app/(site)/data/blogPosts";
import { BLOG_TAGS, tagPath, usedTags } from "@/app/(site)/data/blogTags";
import type { BlogTag } from "@/app/(site)/data/blogTags";
import { pageMetadata } from "@/lib/pageMetadata";
import { SITE_NAME } from "@/lib/site";
import { BlogArchive } from "../../BlogArchive";

interface TagPageProps {
  params: Promise<{ tag: BlogTag }>;
}

// Only tags with a post have a page; any other address is a 404.
export const dynamicParams = false;

export function generateStaticParams(): { tag: BlogTag }[] {
  return usedTags(getAllBlogPosts()).map((tag) => ({ tag }));
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag } = await params;
  return pageMetadata({ title: `Blog: ${BLOG_TAGS[tag]}`, description: `Posts by ${SITE_NAME} tagged ${BLOG_TAGS[tag]}.`, path: tagPath(tag) });
}

export default async function TagPage({ params }: TagPageProps) {
  return <BlogArchive tag={(await params).tag} />;
}
