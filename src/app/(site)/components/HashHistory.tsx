"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Makes Back work after a `#section` was opened from the address bar. The browser adds that history entry itself, and
 * Next.js ignores entries without its own state: coming back to it would change the address but not the page.
 */
export function HashHistory() {
  const router = useRouter();

  useEffect(() => {
    function onHashChange() {
      const { pathname, search, hash } = window.location;
      if (!window.history.state) router.replace(`${pathname}${search}${hash}`, { scroll: false });
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [router]);

  return null;
}
