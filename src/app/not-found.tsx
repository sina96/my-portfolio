import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { PixelSina } from "./(site)/components/PixelSina";
import SiteLayout from "./(site)/layout";

const GREETINGS = ["404!", "lost?", "oh no"];

export default function NotFound() {
  return (
    <SiteLayout>
      <title>{`Page not found | ${SITE_NAME}`}</title>
      <main className="site-main" id="main" tabIndex={-1}>
        <div className="site-mascot-title">
          <h1>Page not found</h1>
          <PixelSina greetings={GREETINGS} />
        </div>
        <p className="site-intro">There’s nothing at this address. It may have moved, or the link has a typo.</p>
        <div className="site-actions site-text-links">
          <Link href="/">Home</Link>
          <Link href="/blog">Blog</Link>
        </div>
      </main>
    </SiteLayout>
  );
}
