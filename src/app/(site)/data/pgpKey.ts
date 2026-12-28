import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readKeys } from "openpgp";

export interface PgpKey {
  armored: string;
  /** "Name <address>", as written in the key. */
  owner: string;
  fingerprint: string;
  /** ISO timestamps. */
  created: string;
  expires?: string;
  revoked: boolean;
}

const KEY_PATH = join(process.cwd(), "src/content/pgp/public-key.asc");

/** Describes a public key. Throws for a private key or more than one, so a mistake stops the build. */
export async function parsePublicKey(armored: string): Promise<PgpKey> {
  if (/PRIVATE KEY/.test(armored)) throw new Error("[PGP] This is a private key. Remove it now and treat it as leaked.");
  const keys = await readKeys({ armoredKeys: armored });
  if (armored.split("-----BEGIN PGP").length !== 2 || keys.length !== 1 || keys[0].isPrivate()) throw new Error("[PGP] Expected exactly one public key.");
  const [key] = keys;
  const expires = await key.getExpirationTime();
  return {
    armored: armored.trim(),
    owner: key.getUserIDs()[0],
    fingerprint: key.getFingerprint().toUpperCase(),
    created: key.getCreationTime().toISOString(),
    expires: expires instanceof Date ? expires.toISOString() : undefined,
    revoked: await key.isRevoked(),
  };
}

/** Sina's current public key. */
export function getPgpKey(): Promise<PgpKey> {
  return parsePublicKey(readFileSync(KEY_PATH, "utf8"));
}
