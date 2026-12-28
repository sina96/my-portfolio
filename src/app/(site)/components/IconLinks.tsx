import { DesktopGlyph } from "@/app/(site)/components/DesktopGlyph";
import type { DesktopGlyphName } from "@/app/(site)/components/DesktopGlyph";

export interface IconLink {
  label: string;
  detail: string;
  href: string;
  icon: DesktopGlyphName;
  /** Lets visitors select the description, such as an email address, instead of clicking through it. */
  selectable?: boolean;
}

/** An address may wrap after its @ on narrow screens. */
function breakable(detail: string) {
  const [name, domain] = detail.split("@");
  return domain ? <>{name}@<wbr />{domain}</> : detail;
}

/** Links with a pixel icon and a short description. The whole row is clickable. */
export function IconLinks({ links }: Readonly<{ links: readonly IconLink[] }>) {
  return (
    <ul className="site-icon-links">
      {links.map(({ label, detail, href, icon, selectable }) => (
        <li key={label}>
          <DesktopGlyph icon={icon} size={32} />
          <div>
            <a href={href} {...(!href.startsWith("mailto:") && { target: "_blank", rel: "noopener noreferrer" })}>{label}</a>
            <span className={selectable ? "site-selectable" : undefined}>{breakable(detail)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
