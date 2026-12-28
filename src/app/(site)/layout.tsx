import { HillStrip } from "./components/HillStrip";
import { SiteFooter } from "./components/SiteFooter";
import { SiteNav } from "./components/SiteNav";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-frame">
      <a href="#main" className="site-skip-link">Skip to content</a>
      <header className="site-header">
        <HillStrip />
        <SiteNav />
      </header>
      {children}
      <SiteFooter />
    </div>
  );
}
