import type { Metadata } from "next";
import { CONTACT_URL, SITE_CONTACT_LINE, SITE_EMAIL, SOCIAL_LINKS, siteAlternates } from "@/lib/site";
import { IconLinks } from "../components/IconLinks";
import type { IconLink } from "../components/IconLinks";
import { PixelSina } from "../components/PixelSina";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Sina Bastani.",
  alternates: siteAlternates("/contact"),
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
      <div className="site-contact-title">
        <h1>Let’s link up!</h1>
        <PixelSina greetings={GREETINGS} />
      </div>
      <p className="site-intro">{SITE_CONTACT_LINE}</p>
      <section aria-labelledby="find-me">
        <h2 id="find-me">Where to find me</h2>
        <IconLinks links={LINKS} />
      </section>
    </main>
  );
}
