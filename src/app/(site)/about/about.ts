import type { DesktopIconName } from "@/app/(main)/components/DesktopIcon";
import { SOCIAL_LINKS } from "@/lib/site";

/** Draft copy, shown on the page only. It must never end up in the CV or its Markdown. */
export const ABOUT_INTRO: readonly string[] = [
  "I’m a software engineer in Stockholm. I’ve spent more than five years on e-commerce backends and integrations, mostly with Java, Spring and AWS. These days I also move systems to the cloud and help teams work with coding agents.",
  "Away from client work I spend a lot of time in the terminal, I’m learning Go, and I swap ideas with Stockholm’s tech community.",
];

export const OFF_THE_CLOCK: ReadonlyArray<{ label: string; detail: string; href: string; icon: DesktopIconName }> = [
  { label: "Films", detail: "What I’ve been watching, on Letterboxd", href: SOCIAL_LINKS.letterboxd, icon: "films" },
  { label: "Music", detail: "Playlists, on Spotify", href: SOCIAL_LINKS.spotify, icon: "music" },
  { label: "Photos", detail: "On Instagram", href: SOCIAL_LINKS.instagram, icon: "instagram" },
];
