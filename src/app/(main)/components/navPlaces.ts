export const XP_PLACES = [
  { href: "/", label: "Home" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/system", label: "System" },
  { href: "/feed.xml", label: "RSS" },
] as const;

export function isCurrentPlace(pathname: string, href: string): boolean {
  return pathname === href || (href === "/blog" && pathname.startsWith("/blog/"));
}
