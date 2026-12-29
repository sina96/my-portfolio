"use client";

/**
 * Moves focus itself instead of following `#main`. The browser would add its own history entry for that,
 * which Next.js ignores: Back would then change the address but leave the wrong page on screen.
 */
export function SkipLink() {
  return (
    <a href="#main" className="site-skip-link" onClick={(event) => {
      const main = document.getElementById("main");
      if (!main) return;
      event.preventDefault();
      main.focus();
      main.scrollIntoView();
    }}>Skip to content</a>
  );
}
