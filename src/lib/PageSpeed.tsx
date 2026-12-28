"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Vercel's speed measuring, but never in a tab that opened on /pgp: that page promises to run only its own scripts. */
export function PageSpeed() {
  const pathname = usePathname();
  const [allowed] = useState(pathname !== "/pgp");
  return allowed ? <SpeedInsights /> : null;
}
