/** The parts of OpenPGP.js the page uses. It is passed in, because the browser loads it only when it's needed. */
export type OpenPgp = Pick<typeof import("openpgp"), "createMessage" | "encrypt" | "readCleartextMessage" | "readKey" | "verify">;

/** Characters, for both fields. */
export const PGP_LIMIT = 100_000;

export async function encryptText(pgp: OpenPgp, armoredKey: string, text: string): Promise<string> {
  const encryptionKeys = await pgp.readKey({ armoredKey });
  return pgp.encrypt({ message: await pgp.createMessage({ text }), encryptionKeys });
}

export type SignatureCheck =
  | { status: "valid"; text: string; signedAt?: Date; extra: boolean }
  | { status: "invalid" | "unsigned" | "unsupported" | "unreadable" };

const SIGNED = /-----BEGIN PGP SIGNED MESSAGE-----\r?\n[\s\S]*?\r?\n-----END PGP SIGNATURE-----/;

/**
 * Checks a clear-signed message against one key. The returned text comes from the signature check itself, never
 * from the pasted text, and `extra` says that something unsigned stood around it.
 */
export async function checkSignature(pgp: OpenPgp, armoredKey: string, pasted: string): Promise<SignatureCheck> {
  const block = SIGNED.exec(pasted)?.[0];
  if (!block) return { status: /-----BEGIN PGP /.test(pasted) ? "unsupported" : "unsigned" };

  const verificationKeys = await pgp.readKey({ armoredKey });
  let message: Awaited<ReturnType<OpenPgp["readCleartextMessage"]>>;
  try {
    message = await pgp.readCleartextMessage({ cleartextMessage: block });
  } catch {
    return { status: "unreadable" };
  }
  const { data, signatures } = await pgp.verify({ message, verificationKeys });
  for (const { verified, signature } of signatures) {
    try {
      await verified;
      const signedAt = (await signature).packets[0]?.created ?? undefined;
      return { status: "valid", text: data, signedAt, extra: pasted.replace(block, "").trim() !== "" };
    } catch {
      // Not by this key, or the text was changed. Another signature may still be good.
    }
  }
  return { status: "invalid" };
}
