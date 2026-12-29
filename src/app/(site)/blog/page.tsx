import type { Metadata } from "next";
import { shareTags } from "@/lib/shareTags";
import { SITE_NAME, siteAlternates } from "@/lib/site";
import { BlogArchive } from "./BlogArchive";

const DESCRIPTION = "Browse all posts by Sina Bastani.";

export const metadata: Metadata = {
  title: "Blog",
  description: DESCRIPTION,
  alternates: siteAlternates("/blog"),
  ...shareTags({ path: "/blog", title: `Blog - ${SITE_NAME}`, description: DESCRIPTION }),
};

export default function BlogPage() {
  return <BlogArchive />;
}
