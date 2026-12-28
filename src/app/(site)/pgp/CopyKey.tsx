"use client";

import { useFeedback } from "../components/useFeedback";

export function CopyKey({ armoredKey }: Readonly<{ armoredKey: string }>) {
  const [feedback, setFeedback] = useFeedback();

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(armoredKey);
      setFeedback("Key copied");
    } catch {
      setFeedback("Couldn’t copy. Try the download instead.");
    }
  }

  return (
    <>
      <button type="button" className="site-button" onClick={() => void copy()}>Copy key</button>
      <span role="status">{feedback}</span>
    </>
  );
}
