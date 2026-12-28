import { DesktopGlyph } from "@/app/(main)/components/DesktopIcon";
import type { DesktopIconName } from "@/app/(main)/components/DesktopIcon";

export interface IconLink {
  label: string;
  detail: string;
  href: string;
  icon: DesktopIconName;
}

/** Links with a pixel icon and a short description. The whole row is clickable. */
export function IconLinks({ links }: Readonly<{ links: readonly IconLink[] }>) {
  return (
    <ul className="site-icon-links">
      {links.map(({ label, detail, href, icon }) => (
        <li key={label}>
          <DesktopGlyph icon={icon} size={32} />
          <div>
            <a href={href} {...(!href.startsWith("mailto:") && { target: "_blank", rel: "noopener noreferrer" })}>{label}</a>
            <span>{detail}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
