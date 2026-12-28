import type { Metadata } from "next";
import { DesktopGlyph } from "@/app/(main)/components/DesktopIcon";
import { getCVContent } from "@/app/(main)/data/cv";
import { currentNow, SITE_NAME, siteAlternates } from "@/lib/site";
import { ABOUT_INTRO, OFF_THE_CLOCK } from "./about";
import { CVActions } from "./CVActions";

const DESCRIPTION = "About Sina Bastani: work experience, current interests, and a CV as PDF or Markdown.";

export const metadata: Metadata = {
  title: "About",
  description: DESCRIPTION,
  alternates: siteAlternates("/about"),
  openGraph: { type: "profile", url: "/about", title: `About - ${SITE_NAME}`, description: DESCRIPTION },
};

export default function AboutPage() {
  const { experience } = getCVContent();
  const now = currentNow();

  return (
    <main id="main" className="site-main site-about" tabIndex={-1}>
      <h1>About me</h1>
      {ABOUT_INTRO.map((paragraph) => <p key={paragraph} className="site-about-intro">{paragraph}</p>)}
      <CVActions />

      {experience.length > 0 && (
        <section aria-labelledby="experience">
          <h2 id="experience">Experience</h2>
          {experience.map(({ name, years, role, summary, assignments }) => (
            <section key={name} className="site-employer" aria-label={name}>
              <div className="site-job">
                <span className="site-job-years">{years}</span>
                <div>
                  <h3>{name}</h3>
                  {role && <p className="site-job-role">{role}</p>}
                  {summary && <p>{summary}</p>}
                </div>
              </div>
              {assignments.map((assignment) => (
                <div key={assignment.name} className="site-job">
                  <span className="site-job-years">{assignment.years}</span>
                  <div>
                    <h4>{assignment.name}</h4>
                    {assignment.role && <p className="site-job-role">{assignment.role}</p>}
                    {assignment.summary && <p>{assignment.summary}</p>}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </section>
      )}

      <div className="site-pair">
        {now.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">Now</h2>
            <dl>{now.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </section>
        )}
        <section aria-labelledby="off-the-clock">
          <h2 id="off-the-clock">Off the clock</h2>
          <ul>
            {OFF_THE_CLOCK.map(({ label, detail, href, icon }) => (
              <li key={label}>
                <DesktopGlyph icon={icon} size={32} />
                <div>
                  <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                  <span>{detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
