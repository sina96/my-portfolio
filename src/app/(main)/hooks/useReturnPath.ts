"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordXpPath, restoreXpPath } from "../components/returnPath";

/** Record each page shown, so System's OK button can return to the one before it. */
export function useReturnPath(): void {
  const pathname = usePathname();

  useEffect(() => recordXpPath(pathname), [pathname]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) restoreXpPath(); };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
}
