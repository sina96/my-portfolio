import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** The year is the year of the build, because every page with this footer is static. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <ul>
        <li><Link href="/system">This website</Link></li>
        <li><Link href="/contact">Contact</Link></li>
        <li><Link href="/cv">CV</Link></li>
      </ul>
      <p>© {new Date().getUTCFullYear()} {SITE_NAME}</p>
    </footer>
  );
}
