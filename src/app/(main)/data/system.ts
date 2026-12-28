import type { SystemGlyphName } from "@/app/(site)/system/SystemGlyph";

export interface BuildInfo {
  sha: string | null;
  shortSha: string | null;
  message: string | null;
  branch: string | null;
  builtAt: string;
  local: boolean;
}

export interface SecurityScan {
  scanner: string;
  result: string;
  scannedOn: string;
  url: string;
}

export type SecurityCheckId =
  | "hsts" | "tls" | "origin" | "dnssec" | "caa" | "mailAuth" | "dmarcReject" | "mtaSts" | "securityTxt" | "access";

export interface SecurityCheck {
  id: SecurityCheckId;
  label: string;
  detail: string;
  done: boolean;
}

export interface IconItem {
  icon: SystemGlyphName;
  label: string;
  detail: string;
}

interface InfraSetting {
  label: string;
  value: string;
}

type InfraSettingKey = "minTls" | "sslMode" | "alwaysHttps" | "tls13" | "dnssec" | "dmarcPolicy" | "spfAll";

const REPOSITORY = "https://github.com/sina96/my-portfolio";

export const SYSTEM = {
  stack: [
    { icon: "globe", label: "Website", detail: "Next.js 16, on Vercel" },
    { icon: "cloud", label: "Domain", detail: "Cloudflare DNS, with DNSSEC" },
    { icon: "inbox", label: "Email", detail: "Cloudflare Email Routing" },
    { icon: "blog", label: "Writing", detail: "Sveltia CMS, saved as Markdown in the repository" },
    { icon: "shield", label: "Admin access", detail: "Cloudflare Zero Trust" },
    { icon: "gear", label: "Infrastructure", detail: "OpenTofu and GitHub Actions" },
  ] satisfies readonly IconItem[],
  links: {
    infrastructure: `${REPOSITORY}/tree/main/infra`,
    guide: `${REPOSITORY}/blob/main/docs/howto/INFRA.md`,
    workflow: `${REPOSITORY}/blob/main/.github/workflows/infra.yml`,
    commits: `${REPOSITORY}/commit/`,
  },
} as const;

export type Provider = "you" | "cloudflare" | "vercel" | "github" | "app";

export interface FlowStep {
  icon: SystemGlyphName;
  label: string;
  /** Who runs this step. */
  provider: Provider;
  by: string;
}

export const NETWORK: Readonly<Record<"visitor" | "admin", { label: string; steps: readonly FlowStep[] }>> = {
  visitor: {
    label: "Visitor",
    steps: [
      { icon: "desktop", label: "Browser", provider: "you", by: "Anyone" },
      { icon: "cloud", label: "DNS", provider: "cloudflare", by: "Cloudflare" },
      { icon: "globe", label: "Edge", provider: "vercel", by: "Vercel" },
      { icon: "home", label: "Site", provider: "app", by: "Next.js" },
    ],
  },
  admin: {
    label: "Admin",
    steps: [
      { icon: "desktop", label: "Browser", provider: "you", by: "Me" },
      { icon: "shield", label: "Access", provider: "cloudflare", by: "Cloudflare" },
      { icon: "key", label: "JWT check", provider: "app", by: "Next.js" },
      { icon: "blog", label: "CMS", provider: "app", by: "Sveltia" },
      { icon: "github", label: "Commit", provider: "github", by: "GitHub" },
      { icon: "globe", label: "Deploy", provider: "vercel", by: "Vercel" },
    ],
  },
};

export const SECURITY_SCANS: readonly SecurityScan[] = [
  { scanner: "SSL Labs", result: "A+", scannedOn: "2026-11-25", url: "https://www.ssllabs.com/ssltest/analyze.html?d=sinabastani.dev" },
  { scanner: "Mozilla Observatory", result: "B+", scannedOn: "2026-11-25", url: "https://developer.mozilla.org/en-US/observatory/analyze?host=sinabastani.dev" },
  { scanner: "internet.nl (website)", result: "86%", scannedOn: "2026-11-25", url: "https://internet.nl/site/sinabastani.dev/" },
  { scanner: "internet.nl (email)", result: "93%", scannedOn: "2026-11-25", url: "https://internet.nl/mail/sinabastani.dev/" },
];

export const INFRA_SETTINGS: Readonly<Record<InfraSettingKey, InfraSetting>> = {
  minTls: { label: "Minimum TLS version", value: "1.2" },
  sslMode: { label: "Cloudflare → origin encryption", value: "Full (strict)" },
  alwaysHttps: { label: "Always use HTTPS (proxied hosts)", value: "On" },
  tls13: { label: "TLS 1.3", value: "On" },
  dnssec: { label: "DNSSEC", value: "On" },
  dmarcPolicy: { label: "DMARC policy", value: "quarantine" },
  spfAll: { label: "SPF default", value: "~all" },
};

const setting = (key: InfraSettingKey) => INFRA_SETTINGS[key].value;

/** What is set up and what is still missing. Values come from INFRA_SETTINGS so the sync test covers them. */
export const SECURITY_CHECKS: readonly SecurityCheck[] = [
  { id: "hsts", label: "HSTS preload", detail: "Tells browsers to use HTTPS and nothing else.", done: true },
  { id: "tls", label: `TLS ${setting("minTls")}+ only`, detail: "Older versions are refused on the addresses that go through Cloudflare.", done: Number(setting("minTls")) >= 1.2 },
  { id: "origin", label: `${setting("sslMode")} to origin`, detail: "Cloudflare checks the server’s certificate before passing a request on.", done: setting("sslMode") === "Full (strict)" },
  { id: "dnssec", label: "DNSSEC", detail: "DNS answers are signed, so they can’t be forged.", done: setting("dnssec") === "On" },
  { id: "caa", label: "CAA records", detail: "Only the listed authorities may issue certificates for the domain.", done: true },
  { id: "mailAuth", label: `SPF ${setting("spfAll")}, DKIM, DMARC`, detail: "Let mail servers check that a message really comes from this domain.", done: true },
  { id: "dmarcReject", label: "DMARC reject", detail: `The policy for mail that fails the check is “${setting("dmarcPolicy")}” for now.`, done: setting("dmarcPolicy") === "reject" },
  { id: "mtaSts", label: "MTA-STS", detail: "Would require encryption for incoming mail.", done: false },
  { id: "securityTxt", label: "security.txt", detail: "Says where to report a security problem.", done: true },
  { id: "access", label: "CMS behind Zero Trust", detail: "The editor can only be reached after a Cloudflare login.", done: true },
];

export const AUTOMATION: readonly IconItem[] = [
  { icon: "globe", label: "Deploys", detail: "Every push to main goes live." },
  { icon: "box", label: "Dependencies", detail: "Renovate opens pull requests on Mondays." },
  { icon: "gear", label: "Infrastructure", detail: "Planned on each pull request, applied after approval." },
  { icon: "clock", label: "Drift check", detail: "Once a week, the code is compared with what is really running." },
];

let warnedAboutLocalBuild = false;

/** Read the Vercel deployment snapshot at prerender time, or describe a local build. */
export function getBuildInfo(env: Partial<NodeJS.ProcessEnv> = process.env, now: Date = new Date()): BuildInfo {
  const sha = env.VERCEL_GIT_COMMIT_SHA?.trim() || null;
  const builtAt = now.toISOString();
  if (!sha) {
    if (process.env.NODE_ENV !== "test" && !warnedAboutLocalBuild) {
      console.warn("[System] VERCEL_GIT_COMMIT_SHA missing; showing local build.");
      warnedAboutLocalBuild = true;
    }
    return { sha: null, shortSha: null, message: null, branch: null, builtAt, local: true };
  }
  return {
    sha,
    shortSha: sha.slice(0, 7),
    message: env.VERCEL_GIT_COMMIT_MESSAGE?.split(/\r\n?|\n/, 1)[0].trim() || null,
    branch: env.VERCEL_GIT_COMMIT_REF?.trim() || null,
    builtAt,
    local: false,
  };
}
