import type { Metadata } from "next";
import { siteAlternates } from "@/lib/site";
import { BlogArchive } from "./BlogArchive";

export const metadata: Metadata = {
  title: "Blog",
  description: "Browse all posts by Sina Bastani.",
  alternates: siteAlternates("/blog"),
};

export default function BlogPage() {
  return <BlogArchive />;
}
