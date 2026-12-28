import { HillStrip } from "./components/HillStrip";
import { SiteFooter } from "./components/SiteFooter";
import { SiteNav } from "./components/SiteNav";
import { SkipLink } from "./components/SkipLink";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-frame">
      <SkipLink />
      <header className="site-header">
        <HillStrip />
        <SiteNav />
      </header>
      {children}
      <SiteFooter />
    </div>
  );
}
