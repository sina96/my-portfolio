import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DesktopGlyph } from "@/app/(site)/components/DesktopGlyph";
import { AUTOMATION, getBuildInfo, SECURITY_CHECKS, SECURITY_SCANS, SYSTEM } from "@/app/(site)/data/system";
import type { BuildInfo, IconItem, SecurityCheck } from "@/app/(site)/data/system";
import { SHARE_IMAGE_SIZE } from "@/lib/shareImage";
import { SITE_NAME, SITE_TAGLINE, siteAlternates } from "@/lib/site";
import { NetworkDiagram } from "./NetworkDiagram";
import { SystemGlyph } from "./SystemGlyph";
import { SystemTabs } from "./SystemTabs";

const title = "This website";
const description = "How sinabastani.dev is built and run: Cloudflare, Zero Trust, OpenTofu and automated deploys.";

export const metadata: Metadata = {
  title,
  description,
  alternates: siteAlternates("/system"),
  openGraph: {
    type: "website",
    title,
    description,
    url: "/system",
    siteName: SITE_NAME,
    images: [{ url: "/opengraph-image", ...SHARE_IMAGE_SIZE, type: "image/png", alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
  },
};

/** Draft copy. */
const INTRO = "This site is a small Next.js app that I run like a real product: the domain, email and login rules are code, and every change goes through GitHub.";

const formatDate = (value: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(value);

function ExternalLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function Row({ icon, children }: Readonly<{ icon: IconItem["icon"]; children: ReactNode }>) {
  return <li><SystemGlyph icon={icon} size={32} /><div>{children}</div></li>;
}

function Rows({ items }: Readonly<{ items: readonly IconItem[] }>) {
  return (
    <ul className="site-rows">
      {items.map(({ icon, label, detail }) => <Row key={label} icon={icon}><strong>{label}</strong><span>{detail}</span></Row>)}
    </ul>
  );
}

function OverviewPanel() {
  return (
    <>
      <Rows items={SYSTEM.stack} />
      <p className="site-system-links">
        <ExternalLink href={SYSTEM.links.infrastructure}>View the code</ExternalLink>
        <ExternalLink href={SYSTEM.links.guide}>How it works</ExternalLink>
      </p>
    </>
  );
}

function Settings({ checks }: Readonly<{ checks: readonly SecurityCheck[] }>) {
  return (
    <dl className="site-settings">
      {checks.map(({ id, label, detail }) => <div key={id}><dt>{label}</dt><dd>{detail}</dd></div>)}
    </dl>
  );
}

function SecurityPanel() {
  const missing = SECURITY_CHECKS.filter(({ done }) => !done);
  return (
    <>
      <h2 id="system-scans">Independent scans</h2>
      <table className="site-grades" aria-labelledby="system-scans">
        <tbody>
          {SECURITY_SCANS.map(({ scanner, result, scannedOn, url }) => (
            <tr key={scanner}>
              <td className="site-grade">{result}</td>
              <th scope="row"><ExternalLink href={url}>{scanner}</ExternalLink></th>
              <td><time dateTime={scannedOn}>{formatDate(new Date(`${scannedOn}T00:00:00Z`))}</time></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>In place</h2>
      <Settings checks={SECURITY_CHECKS.filter(({ done }) => done)} />
      {missing.length > 0 && <>
        <h2>Not yet</h2>
        <Settings checks={missing} />
      </>}
    </>
  );
}

function UpdatesPanel({ build, date }: Readonly<{ build: BuildInfo; date: string }>) {
  return (
    <>
      <h2>This version</h2>
      <ul className="site-rows">
        <Row icon="system">
          <strong>{build.message ?? "Local build"}</strong>
          <span>
            {build.sha && <><ExternalLink href={`${SYSTEM.links.commits}${encodeURIComponent(build.sha)}`}><code>{build.shortSha}</code></ExternalLink> · </>}
            {build.branch && <>{build.branch} · </>}
            <time dateTime={build.builtAt}>{date}, {build.builtAt.slice(11, 16)} UTC</time>
          </span>
        </Row>
      </ul>
      <h2>Maintenance</h2>
      <Rows items={AUTOMATION} />
      <p className="site-system-links"><ExternalLink href={SYSTEM.links.workflow}>View the workflow</ExternalLink></p>
    </>
  );
}

/** How the site is built and run, as a snapshot taken at build time. */
export default function SystemPage() {
  const build = getBuildInfo();
  const date = formatDate(new Date(build.builtAt));
  return (
    <main id="main" className="site-main site-system" tabIndex={-1}>
      <div className="site-mascot-title">
        <h1>{title}</h1>
        <DesktopGlyph icon="desktop" size={48} />
      </div>
      <p className="site-intro">{INTRO}</p>
      {/* The ids are also the page's hash links, so "general" stays. */}
      <SystemTabs tabs={[
        { id: "general", label: "Overview", content: <OverviewPanel /> },
        { id: "network", label: "Network", content: <NetworkDiagram /> },
        { id: "security", label: "Security", content: <SecurityPanel /> },
        { id: "updates", label: "Updates", content: <UpdatesPanel build={build} date={date} /> },
      ]} />
      <p className="site-snapshot">Recorded when the site was last built, on <time dateTime={build.builtAt}>{date}</time>.</p>
    </main>
  );
}
