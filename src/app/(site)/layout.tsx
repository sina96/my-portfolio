import { HashHistory } from "./components/HashHistory";
import { HillStrip } from "./components/HillStrip";
import { SiteFooter } from "./components/SiteFooter";
import { SiteNav } from "./components/SiteNav";
import { SkipLink } from "./components/SkipLink";
// Not used here. The 404 page adds PixelSina to this frame and ships with every page; importing it here too
// lets the build share one bundle. Without it most pages load the frame's code twice (10 kB).
import "./components/PixelSina";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-frame">
      <HashHistory />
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
