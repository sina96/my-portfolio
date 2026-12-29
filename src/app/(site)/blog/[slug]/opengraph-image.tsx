import { notFound } from "next/navigation";
import { SITE_NAME } from "@/lib/site";
import { SHARE_IMAGE_SIZE } from "@/lib/pageMetadata";
import { shareImage } from "@/lib/shareImage";
import { formatPostDate } from "@/app/(site)/components/BlogDate";
import { getAllBlogPosts } from "@/app/(site)/data/blogPosts";

export const alt = `Blog post by ${SITE_NAME}`;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllBlogPosts().map(({ slug }) => ({ slug }));
}

export default async function PostOpenGraphImage({ params }: Readonly<{ params: Promise<{ slug: string }> }>) {
  const { slug } = await params;
  const post = getAllBlogPosts().find((entry) => entry.slug === slug);
  if (!post) notFound();
  return shareImage({ title: post.title, text: post.excerpt, note: `Blog · ${formatPostDate(post.date)}` });
}
