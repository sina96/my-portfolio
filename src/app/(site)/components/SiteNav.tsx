"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReturnPath } from "@/app/(main)/hooks/useReturnPath";
import { useTheme } from "@/app/(main)/hooks/useTheme";
import { SITE_NAME } from "@/lib/site";
import { navCurrent, SITE_NAV } from "../siteNav";

/** Main navigation and the theme toggle. CSS picks the toggle's label, so it is right before hydration. */
export function SiteNav() {
  const pathname = usePathname();
  const { toggleDarkMode } = useTheme();
  useReturnPath();

  return (
    <nav className="site-nav" aria-label="Main">
      <Link href="/" className="site-name" aria-current={navCurrent(pathname, "/")}>{SITE_NAME}</Link>
      <ul>
        {SITE_NAV.map(({ href, label }) => (
          <li key={href}><Link href={href} aria-current={navCurrent(pathname, href)}>{label}</Link></li>
        ))}
      </ul>
      <button type="button" className="site-theme" onClick={toggleDarkMode}>
        <span className="site-theme-day">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M10.5 1.8A6.5 6.5 0 1 0 14.4 10 5.4 5.4 0 0 1 10.5 1.8z" /></svg>
          <span>Night mode</span>
        </span>
        <span className="site-theme-night">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="3.4" fill="currentColor" />
            <path stroke="currentColor" strokeWidth="1.5" d="M8 .8v2.4M8 12.8v2.4M.8 8h2.4M12.8 8h2.4M2.9 2.9l1.7 1.7M11.4 11.4l1.7 1.7M2.9 13.1l1.7-1.7M11.4 4.6l1.7-1.7" />
          </svg>
          <span>Day mode</span>
        </span>
      </button>
    </nav>
  );
}
