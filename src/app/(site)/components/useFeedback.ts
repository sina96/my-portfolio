import { useEffect, useState } from "react";

/** A short status message that clears itself, for buttons that copy something. */
export function useFeedback(duration = 4000): [string, (message: string) => void] {
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), duration);
    return () => window.clearTimeout(timer);
  }, [feedback, duration]);

  return [feedback, setFeedback];
}
