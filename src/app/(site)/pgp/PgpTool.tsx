"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { RefObject } from "react";
import { useFeedback } from "../components/useFeedback";
import { checkSignature, encryptText, PGP_LIMIT } from "./pgp";
import type { OpenPgp, SignatureCheck } from "./pgp";

interface PgpToolProps {
  armoredKey: string;
  expires?: string;
  revoked: boolean;
  /** `mailto:` address for the finished message. */
  emailUrl: string;
}

const NO_LIBRARY = "Couldn’t load the encryption tool. Check your connection and try again.";
const TOO_LONG = `That’s too long. The limit is ${PGP_LIMIT.toLocaleString("en-GB")} characters.`;
const CHECK_MESSAGES = {
  invalid: "No. This wasn’t signed with my key, or it was changed afterwards.",
  unsigned: "There’s no signature in this text.",
  unsupported: "This kind of message can’t be checked here. It needs to be a signed text message.",
  unreadable: "Couldn’t read this message. Paste all of it, including the lines with dashes.",
} as const;

let library: Promise<OpenPgp> | undefined;

/** Loads OpenPGP.js once, as a single file, so the tool works offline after. A failed load can be tried again. */
function loadLibrary(): Promise<OpenPgp> {
  library ??= import("openpgp").catch((error: unknown) => {
    library = undefined;
    throw error;
  });
  return library;
}

const never = () => () => {};
const formatDate = (date: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(date);

/** Encrypts a message and checks signatures. Everything happens in the browser and nothing is stored. */
export function PgpTool({ armoredKey, expires, revoked, emailUrl }: Readonly<PgpToolProps>) {
  const id = useId();
  const [message, setMessage] = useState("");
  const [encrypted, setEncrypted] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [signed, setSigned] = useState("");
  const [check, setCheck] = useState<SignatureCheck>();
  const [checkProblem, setCheckProblem] = useState("");
  const [feedback, setFeedback] = useFeedback();
  const result = useRef<HTMLTextAreaElement>(null);
  // Each goes up when its own text changes, so a slow answer never appears next to newer text. They are separate, so
  // using one tool never cancels the other.
  const messageVersion = useRef(0);
  const signedVersion = useRef(0);
  const expired = useSyncExternalStore(never, () => expires !== undefined && Date.now() > Date.parse(expires), () => false);
  const unusable = revoked || expired;

  useEffect(() => {
    // The browser can keep a page in memory and bring it back with everything in it.
    const forget = () => {
      messageVersion.current++;
      signedVersion.current++;
      flushSync(() => {
        setMessage(""); setEncrypted(""); setProblem(""); setBusy(false);
        setSigned(""); setCheck(undefined); setCheckProblem("");
      });
    };
    window.addEventListener("pagehide", forget);
    return () => window.removeEventListener("pagehide", forget);
  }, []);

  const prepare = () => { loadLibrary().catch(() => {}); };

  function changeMessage(value: string): void {
    messageVersion.current++;
    setMessage(value); setEncrypted(""); setProblem(""); setBusy(false); setFeedback("");
  }

  function changeSigned(value: string): void {
    signedVersion.current++;
    setSigned(value); setCheck(undefined); setCheckProblem("");
  }

  /** Runs a job with the library, and drops the answer if the text changed in the meantime. */
  async function run<T>(version: RefObject<number>, job: (pgp: OpenPgp) => Promise<T>, done: (value: T) => void, fail: (text: string) => void, failure: string): Promise<void> {
    const started = ++version.current;
    let text = NO_LIBRARY;
    try {
      const pgp = await loadLibrary();
      text = failure;
      const value = await job(pgp);
      if (started === version.current) done(value);
    } catch {
      if (started === version.current) fail(text);
    }
  }

  async function encrypt(): Promise<void> {
    setEncrypted(""); setFeedback("");
    if (!message.trim()) return setProblem("Write a message first.");
    if (message.length > PGP_LIMIT) return setProblem(TOO_LONG);
    setProblem("");
    setBusy(true);
    await run(messageVersion, (pgp) => encryptText(pgp, armoredKey, message), (value) => { setEncrypted(value); setBusy(false); },
      (text) => { setProblem(text); setBusy(false); }, "Couldn’t encrypt the message. Nothing was sent.");
  }

  async function copy(): Promise<void> {
    // The browser may ask for permission first. By then the result on screen can be another one.
    const copied = messageVersion.current;
    try {
      await navigator.clipboard.writeText(encrypted);
      if (copied === messageVersion.current) setFeedback("Copied. Now paste it into an email.");
    } catch {
      if (copied !== messageVersion.current) return;
      result.current?.focus();
      result.current?.select();
      setFeedback("Couldn’t copy. The text is selected, so press Ctrl+C or ⌘C.");
    }
  }

  async function checkSigned(): Promise<void> {
    setCheck(undefined);
    if (!signed.trim()) return setCheckProblem("Paste a signed message first.");
    if (signed.length > PGP_LIMIT) return setCheckProblem(TOO_LONG);
    setCheckProblem("");
    await run(signedVersion, (pgp) => checkSignature(pgp, armoredKey, signed), setCheck, setCheckProblem, CHECK_MESSAGES.unreadable);
  }

  const field = { autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false, onFocus: prepare } as const;

  return (
    <div className="site-pgp-tool">
      <section aria-labelledby={`${id}-write`}>
        <h2 id={`${id}-write`}>Write a message</h2>
        {unusable && <p className="site-pgp-note">{revoked ? "This key is no longer valid" : "This key has expired"}, so the tool is off for now. Please send a normal email instead.</p>}
        <label htmlFor={`${id}-message`}>Your message</label>
        <textarea id={`${id}-message`} rows={7} value={message} disabled={unusable} {...field} spellCheck={false} onChange={(event) => changeMessage(event.target.value)} />
        <div className="site-actions">
          <button type="button" className="site-button site-button-main" disabled={unusable || busy} onClick={() => void encrypt()}>Encrypt</button>
          <button type="button" className="site-button" onClick={() => changeMessage("")}>Clear</button>
          <span role="status">{problem || (busy ? "Encrypting…" : encrypted && "Encrypted. Copy it into an email to me.")}</span>
        </div>
        {encrypted && (
          <div className="site-pgp-result">
            <label htmlFor={`${id}-result`}>Encrypted message</label>
            <textarea id={`${id}-result`} ref={result} rows={8} readOnly value={encrypted} spellCheck={false} />
            <div className="site-actions">
              <button type="button" className="site-button" onClick={() => void copy()}>Copy</button>
              <a className="site-button" href={emailUrl}>Open email</a>
              <span role="status">{feedback}</span>
            </div>
          </div>
        )}
      </section>

      <details onToggle={(event) => { if (event.currentTarget.open) prepare(); }}>
        <summary>Did this really come from me?</summary>
        <p>If I sent you a signed message, paste all of it here to check it against the key on this page.</p>
        <label htmlFor={`${id}-signed`}>Signed message</label>
        <textarea id={`${id}-signed`} rows={7} value={signed} {...field} onChange={(event) => changeSigned(event.target.value)} />
        <div className="site-actions">
          <button type="button" className="site-button" onClick={() => void checkSigned()}>Check</button>
          <button type="button" className="site-button" onClick={() => changeSigned("")}>Clear</button>
        </div>
        <div role="status" className="site-pgp-answer">
          {checkProblem || (check && check.status !== "valid" && CHECK_MESSAGES[check.status])}
          {check?.status === "valid" && (
            <>
              <p>Yes. It was signed with my key{check.signedAt && ` on ${formatDate(check.signedAt)}`}.
                {check.extra && " Careful: you also pasted text that isn’t signed. Only the text below is from me."}</p>
              <pre tabIndex={0} aria-label="Signed text">{check.text}</pre>
            </>
          )}
        </div>
      </details>
    </div>
  );
}
