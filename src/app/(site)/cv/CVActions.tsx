"use client";

import { useFeedback } from "../components/useFeedback";

async function loadMarkdown(): Promise<Blob> {
  const response = await fetch("/cv.md");
  if (!response.ok) throw new Error(`CV request failed: ${response.status}`);
  return new Blob([await response.text()], { type: "text/plain" });
}

/** The full CV, to read, keep or paste. */
export function CVActions() {
  const [feedback, setFeedback] = useFeedback();

  async function copy(): Promise<void> {
    try {
      // Safari only allows copying during the click, so it gets the promise rather than the finished text.
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": loadMarkdown() })]);
      setFeedback("CV copied");
    } catch {
      setFeedback("Couldn’t copy. Try the download instead.");
    }
  }

  return (
    <div className="site-actions" role="group" aria-label="My CV">
      <a className="site-button site-button-main" href="/cv.pdf" target="_blank" rel="noopener noreferrer">CV as PDF</a>
      <a className="site-button" href="/cv.md" download="Sina-Bastani-CV.md">Download Markdown</a>
      <button type="button" className="site-button" onClick={() => void copy()}>Copy Markdown</button>
      <span role="status">{feedback}</span>
    </div>
  );
}
