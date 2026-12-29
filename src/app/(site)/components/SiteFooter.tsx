import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** Home shows on blog posts only (frame.css). The year is the year of the build, because every page with this footer is static. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <ul>
        <li className="site-footer-home"><Link href="/">Home</Link></li>
        <li><Link href="/contact">Contact</Link></li>
        <li><Link href="/cv">CV</Link></li>
      </ul>
      <div className="site-footer-about">
        <Link href="/system">About this website</Link>
        <p>© {new Date().getUTCFullYear()} {SITE_NAME}</p>
      </div>
    </footer>
  );
}
