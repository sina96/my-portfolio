import type { Metadata } from "next";
import { pageMetadata } from "@/lib/pageMetadata";
import { BlogArchive } from "./BlogArchive";

export const metadata: Metadata = pageMetadata({ title: "Blog", description: "Browse all posts by Sina Bastani.", path: "/blog" });

export default function BlogPage() {
  return <BlogArchive />;
}
