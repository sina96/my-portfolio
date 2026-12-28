import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { currentNow, SITE_NAME, siteAlternates } from "@/lib/site";
import { IconLinks } from "../components/IconLinks";
import { CVActions } from "./CVActions";
import { CV_INTRO, LATEST_EXPERIENCE, OFF_THE_CLOCK, PROJECTS } from "./cvPage";

const DESCRIPTION = "Sina Bastani’s CV as PDF or Markdown, latest experience and personal projects.";

export const metadata: Metadata = {
  title: "CV",
  description: DESCRIPTION,
  alternates: siteAlternates("/cv"),
  openGraph: { type: "profile", url: "/cv", title: `CV - ${SITE_NAME}`, description: DESCRIPTION },
};

export default function CVPage() {
  const now = currentNow();

  return (
    <main id="main" className="site-main site-cv" tabIndex={-1}>
      <h1>CV</h1>
      <p className="site-intro">{CV_INTRO}</p>
      <CVActions />

      <section aria-labelledby="experience">
        <h2 id="experience">Latest experience</h2>
        {LATEST_EXPERIENCE.map(({ years, name, role, text }) => (
          <div key={name} className="site-job">
            <span className="site-job-years">{years}</span>
            <div>
              <h3>{name}</h3>
              <p className="site-job-role">{role}</p>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="projects" aria-labelledby="projects-title">
        <h2 id="projects-title">Personal projects</h2>
        <ul className="site-projects">
          {PROJECTS.map(({ name, text, image, alt, href, linkLabel }) => (
            <li key={name}>
              <Image src={image} alt={alt} sizes="(width < 760px) 100vw, 330px" />
              <h3>{name}</h3>
              <p>{text}</p>
              {href.startsWith("/")
                ? <Link href={href}>{linkLabel}</Link>
                : <a href={href} target="_blank" rel="noopener noreferrer">{linkLabel}</a>}
            </li>
          ))}
        </ul>
      </section>

      <div className="site-pair">
        {now.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">Now</h2>
            <dl>{now.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </section>
        )}
        <section aria-labelledby="off-the-clock">
          <h2 id="off-the-clock">Off the clock</h2>
          <IconLinks links={OFF_THE_CLOCK} />
        </section>
      </div>
    </main>
  );
}
