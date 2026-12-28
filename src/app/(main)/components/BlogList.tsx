import Link from "next/link";
import type { BlogPost } from "../types/blog";
import { BlogDate } from "./BlogDate";

export function BlogList({ posts }: Readonly<{ posts: readonly BlogPost[] }>) {
  if (!posts.length) return <p>No blog posts yet.</p>;

  return (
    <ul className="xp-post-list">
      {posts.map((post) => (
        <li key={post.slug}>
          <div className="xp-post-row">
            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            <BlogDate date={post.date} />
          </div>
          <p>{post.excerpt}</p>
        </li>
      ))}
    </ul>
  );
}
