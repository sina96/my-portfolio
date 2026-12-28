import Link from "next/link";
import { getAllBlogPosts } from "@/app/(site)/data/blogPosts";
import { CONTACT_URL, SOCIAL_LINKS } from "@/lib/site";

export function SiteFooter() {
  const posts = getAllBlogPosts();
  const since = posts.at(-1)?.date.slice(0, 4);

  return (
    <footer className="site-footer">
      {since && <p>{posts.length} {posts.length === 1 ? "post" : "posts"} since {since}</p>}
      <ul>
        <li><a href="/cv.pdf" target="_blank" rel="noopener noreferrer">CV</a></li>
        <li><a href={CONTACT_URL}>Email</a></li>
        <li><Link href="/system">System</Link></li>
        <li><a href="/feed.xml">RSS</a></li>
        <li><a href={SOCIAL_LINKS.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
      </ul>
    </footer>
  );
}
