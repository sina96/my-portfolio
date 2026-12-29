import type { StaticImageData } from "next/image";
import hillsImage from "@/assets/images/pixel-hills.png";
import ytunesImage from "@/assets/images/ytunes.png";
import { SOCIAL_LINKS } from "@/lib/site";
import type { IconLink } from "../components/IconLinks";

// Copy for the CV page. It is separate from the CV itself (src/content/cv/), so update both when a job changes.

/** Draft copy. */
export const CV_INTRO = "Software engineer in Stockholm. Experienced in e-commerce backends and integrations. These days I am interested in learning new languages and trying out agentic workflows.";

interface Job {
  years: string;
  name: string;
  role: string;
  text: string;
}

/** Draft copy. The full history is in the PDF and Markdown. */
export const LATEST_EXPERIENCE: readonly Job[] = [
  {
    years: "2021 – now",
    name: "Axfood IT",
    role: "Backend developer, consultant from Vass Consulting Sweden",
    text: "Currently backend developer in Snabbgross. I’m also one of the AI leads in the ongoing pilots. Before that I worked in Willys team as well.",
  },
];

interface Project {
  name: string;
  text: string;
  image: StaticImageData;
  alt: string;
  href: string;
  linkLabel: string;
}

/** Personal projects only. Client work belongs in the CV. */
export const PROJECTS: readonly Project[] = [
  {
    name: "yTunes",
    text: "A music player for the terminal, written in Go. I was tired of switching between Chrome and terminal.",
    image: ytunesImage,
    alt: "yTunes playing a song in a terminal",
    href: "https://github.com/sina96/ytunes",
    linkLabel: "Source on GitHub",
  },
  {
    name: "This site",
    text: "Pixel hills drawn in code, with DNS, email and login rules managed as code too.",
    image: hillsImage,
    alt: "Pixel-art hills under a sunset sky",
    href: "/system",
    linkLabel: "See how it’s built",
  },
];

export const OFF_THE_CLOCK: readonly IconLink[] = [
  { label: "Films", detail: "What I’ve been watching, on Letterboxd", href: SOCIAL_LINKS.letterboxd, icon: "films" },
  { label: "Music", detail: "Playlists, on Spotify", href: SOCIAL_LINKS.spotify, icon: "music" },
  { label: "Photos", detail: "On Instagram", href: SOCIAL_LINKS.instagram, icon: "instagram" },
];
