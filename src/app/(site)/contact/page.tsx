import type { Metadata } from "next";
import { shareTags } from "@/lib/shareTags";
import { CONTACT_URL, SITE_CONTACT_LINE, SITE_EMAIL, SITE_NAME, SOCIAL_LINKS, siteAlternates } from "@/lib/site";
import { IconLinks } from "../components/IconLinks";
import type { IconLink } from "../components/IconLinks";
import { PixelSina } from "../components/PixelSina";

const DESCRIPTION = "Get in touch with Sina Bastani.";

export const metadata: Metadata = {
  title: "Contact",
  description: DESCRIPTION,
  alternates: siteAlternates("/contact"),
  ...shareTags({ path: "/contact", title: `Contact - ${SITE_NAME}`, description: DESCRIPTION }),
};

const GREETINGS = ["hi!", "say hi →", "your move", "email me"];

const LINKS: readonly IconLink[] = [
  { label: "Email", detail: SITE_EMAIL, href: CONTACT_URL, icon: "contact", selectable: true },
  { label: "LinkedIn", detail: "Work and career", href: SOCIAL_LINKS.linkedin, icon: "linkedin" },
  { label: "GitHub", detail: "Code and this site", href: SOCIAL_LINKS.github, icon: "github" },
];

export default function ContactPage() {
  return (
    <main id="main" className="site-main site-contact" tabIndex={-1}>
      <div className="site-mascot-title">
        <h1>Let’s link up!</h1>
        <PixelSina greetings={GREETINGS} />
      </div>
      <p className="site-intro">{SITE_CONTACT_LINE}</p>
      <section aria-labelledby="find-me">
        <h2 id="find-me">Where to find me</h2>
        <IconLinks links={LINKS} />
      </section>
      {/* A full page load on purpose, so /pgp starts with its own security policy and no scripts from here. */}
      <p className="site-contact-pgp">Something confidential? <a href="/pgp">Encrypt it first</a>.</p>
    </main>
  );
}
