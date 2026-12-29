import type { Metadata } from "next";
import { getPgpKey } from "@/app/(site)/data/pgpKey";
import { shareTags } from "@/lib/shareTags";
import { SITE_EMAIL, SITE_NAME, SOCIAL_LINKS, siteAlternates } from "@/lib/site";
import { CopyKey } from "./CopyKey";
import { PgpTool } from "./PgpTool";

const DESCRIPTION = "Encrypt a message to Sina Bastani in your browser, or check a signature.";

export const metadata: Metadata = {
  title: "Encrypted messages",
  description: DESCRIPTION,
  alternates: siteAlternates("/pgp"),
  ...shareTags({ path: "/pgp", title: `Encrypted messages - ${SITE_NAME}`, description: DESCRIPTION }),
};

const formatDate = (value: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));

export default async function PgpPage() {
  const key = await getPgpKey();

  return (
    <main id="main" className="site-main site-pgp" tabIndex={-1}>
      <h1>Something confidential?</h1>
      {/* Draft copy. Don't promise more than this: see docs/howto/ENCRYPTED_MESSAGES.md. */}
      <p className="site-intro">Write it here, encrypt it, and paste the result into an email. The result is encrypted with my public key.</p>
      <p>Your message is encrypted in your browser. This page doesn’t send or save what you type. The email’s subject, sender and time stay visible, and a browser extension could still read what you type.</p>
      <noscript><p className="site-pgp-note">The tool needs JavaScript. You can still download my key and use it in your own PGP app.</p></noscript>

      <PgpTool armoredKey={key.armored} expires={key.expires} revoked={key.revoked} emailUrl={`mailto:${SITE_EMAIL}?subject=Encrypted%20message`} />

      <section aria-labelledby="key">
        <h2 id="key">My public key</h2>
        <dl className="site-pgp-key">
          <div><dt>For</dt><dd>{key.owner}</dd></div>
          <div><dt>Fingerprint</dt><dd><code>{key.fingerprint.match(/.{4}/g)?.join(" ")}</code></dd></div>
          <div><dt>Created</dt><dd>{formatDate(key.created)}</dd></div>
          <div><dt>Expires</dt><dd>{key.expires ? formatDate(key.expires) : "Never"}</dd></div>
        </dl>
        <p>This page and the key come from the same place, so compare the fingerprint with the one on <a href={SOCIAL_LINKS.github} target="_blank" rel="noopener noreferrer">my GitHub profile</a>.</p>
        <div className="site-actions">
          <a className="site-button" href="/pgp.asc" download="sina-bastani.asc">Download key</a>
          <CopyKey armoredKey={key.armored} />
        </div>
      </section>
    </main>
  );
}
