"use client";

import { useFeedback } from "./useFeedback";

/** Copies an address and says so. `about` tells screen readers which link it is when a page has several. */
export function CopyLink({ url, about }: Readonly<{ url: string; about?: string }>) {
  const [feedback, setFeedback] = useFeedback(2200);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("link copied");
    } catch {
      setFeedback("couldn’t copy link");
    }
  }

  return (
    <>
      <button type="button" className="site-text-button" aria-label={about && `Copy link to ${about}`} onClick={() => void copy()}>Copy link</button>
      <span role="status">{feedback}</span>
    </>
  );
}
