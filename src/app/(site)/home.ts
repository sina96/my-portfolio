import type { StaticImageData } from "next/image";
import hillsImage from "@/assets/images/pixel-hills.png";
import ytunesImage from "@/assets/images/ytunes.png";

/** Draft copy for the homepage. */
export const HOME_INTRO = "I’m a backend developer in Stockholm. I work on e-commerce, mostly with Java, Spring and AWS. After hours I build small tools and write about whatever is bugging me.";

/** What pixel Sina says on the homepage, one line per click. Keep them short enough for a phone. */
export const HOME_GREETINGS: readonly string[] = ["hi!", "welcome!", "yes, human", "scroll down ↓"];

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
    text: "A music player for the terminal, written in Go. I was tired of Chrome tabs eating my RAM.",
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
