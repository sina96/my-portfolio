import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(fileURLToPath(import.meta.url));
const dev = process.env.NODE_ENV === "development";

// Next's nonce-free policy keeps prerendering and its inline hydration scripts.
const publicCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self'",
  `connect-src 'self' https://vitals.vercel-insights.com${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// /pgp handles private text, so it may only talk to this site. Links to it are full page loads: a policy belongs to the
// page load, and scripts from the previous page would stay loaded otherwise.
const pgpCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");
const cspHeader = dev ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Renovate handles updates. Without this, Next.js adds a block to AGENTS.md that tells agents to follow its upgrade messages.
  experimental: { agentUpgrade: false },
  async redirects() {
    return [
      { source: "/availability", destination: "/contact", permanent: true },
      // Link previews made before December 2026 still ask for the old address of a post's share image.
      { source: "/blog/:slug/opengraph-image-x8nqxr", destination: "/blog/:slug/opengraph-image-fx5gi7", permanent: true },
    ];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }, {
      source: "/((?!admin(?:/|$)|pgp$|_next/static/|_next/image).*)",
      headers: [{ key: cspHeader, value: publicCsp }],
    }, {
      source: "/pgp",
      headers: [{ key: cspHeader, value: pgpCsp }],
    }];
  },
  turbopack: {
    root: rootDir,
  },
};

export default nextConfig;
