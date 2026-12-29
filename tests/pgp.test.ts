import { readdirSync, readFileSync } from "node:fs";
import * as openpgp from "openpgp";
import { beforeAll, describe, expect, test } from "vitest";
import { getPgpKey, parsePublicKey } from "@/app/(site)/data/pgpKey";
import { checkSignature, encryptText } from "@/app/(site)/pgp/pgp";
import { GET } from "@/app/pgp.asc/route";
import { SITE_EMAIL } from "@/lib/site";

// Change this only together with the key, after comparing it with the fingerprint gpg shows.
const FINGERPRINT = "9C1B222141973ACF828E354BA863D67175E2BC5D";

// Throwaway keys, made for each run.
const makeKey = (options = {}) => openpgp.generateKey({ userIDs: [{ name: "Test", email: "test@example.com" }], type: "ecc", curve: "ed25519Legacy", ...options });
let key: Awaited<ReturnType<typeof makeKey>>;
let other: Awaited<ReturnType<typeof makeKey>>;
beforeAll(async () => { [key, other] = await Promise.all([makeKey(), makeKey()]); });

async function sign(text: string, armoredKey: string): Promise<string> {
  const signingKeys = await openpgp.readPrivateKey({ armoredKey });
  return openpgp.sign({ message: await openpgp.createCleartextMessage({ text }), signingKeys });
}

describe("the published key", () => {
  test("is Sina's public key, for the address on the site", async () => {
    const current = await getPgpKey();
    expect(current).toMatchObject({ fingerprint: FINGERPRINT, owner: `Sina Bastani <${SITE_EMAIL}>`, revoked: false });
    expect(current.expires).toMatch(/^2028-12-27T/);
  });

  test("is the only thing in its folder, and never a private key", () => {
    expect(readdirSync("src/content/pgp")).toEqual(["public-key.asc"]);
    expect(readFileSync("src/content/pgp/public-key.asc", "utf8")).not.toContain("PRIVATE");
  });

  // Extending the key replaces the signature that proves its dates. Without the old one, messages signed earlier fail
  // the check. If this fails, follow "Extend it" in docs/howto/ENCRYPTED_MESSAGES.md.
  test("still accepts messages signed since the day it was made", async () => {
    const current = await openpgp.readKey({ armoredKey: (await getPgpKey()).armored });
    await expect(current.getSigningKey(undefined, new Date(current.getCreationTime().getTime() + 60_000))).resolves.toBeDefined();
  });

  test("is what /pgp.asc serves and security.txt points to", async () => {
    const response = await GET();
    expect(response.headers.get("Content-Type")).toBe("application/pgp-keys");
    expect((await parsePublicKey(await response.text())).fingerprint).toBe(FINGERPRINT);
    expect(readFileSync("public/.well-known/security.txt", "utf8")).toContain("Encryption: https://sinabastani.dev/pgp.asc\n");
  });
});

test("refuses a private key and more than one key", async () => {
  await expect(parsePublicKey(key.privateKey)).rejects.toThrow("private key");
  await expect(parsePublicKey(`${key.publicKey}\n${other.publicKey}`)).rejects.toThrow();
});

test("encrypts text that only the matching private key opens", async () => {
  const text = `Hej! 👋 åäö\n${"long ".repeat(15000)}`;
  const armoredMessage = await encryptText(openpgp, key.publicKey, text);
  expect(armoredMessage).toMatch(/^-----BEGIN PGP MESSAGE-----/);
  const open = async (armoredKey: string) => (await openpgp.decrypt({
    message: await openpgp.readMessage({ armoredMessage }), decryptionKeys: await openpgp.readPrivateKey({ armoredKey }),
  })).data;
  expect(await open(key.privateKey)).toBe(text);
  await expect(open(other.privateKey)).rejects.toThrow();
});

describe("checking a signature", () => {
  const check = (text: string) => checkSignature(openpgp, key.publicKey, text);

  test("accepts a message signed with the key, with its date", async () => {
    const result = await check(`\n${(await sign("Hej 👋\n- a list\nthe end", key.privateKey)).replaceAll("\n", "\r\n")}\n`);
    expect(result).toMatchObject({ status: "valid", text: "Hej 👋\n- a list\nthe end", extra: false });
    expect(result.status === "valid" && result.signedAt).toBeInstanceOf(Date);
  });

  test("rejects changed text and other keys", async () => {
    expect(await check((await sign("Pay 100", key.privateKey)).replace("Pay 100", "Pay 900"))).toEqual({ status: "invalid" });
    expect(await check(await sign("Pay 100", other.privateKey))).toEqual({ status: "invalid" });
  });

  test("accepts a message signed before the key expired, and rejects one signed after", async () => {
    const day = 86_400_000;
    const date = new Date(Date.now() - 3 * day);
    const lasting = await makeKey({ date });
    const expired = await openpgp.reformatKey({
      privateKey: await openpgp.readPrivateKey({ armoredKey: lasting.privateKey }),
      userIDs: [{ name: "Test", email: "test@example.com" }], date, keyExpirationTime: day / 1000,
    });
    expect(Date.parse((await parsePublicKey(expired.publicKey)).expires!)).toBeLessThan(Date.now());
    const signAt = async (when: number) => openpgp.sign({
      message: await openpgp.createCleartextMessage({ text: "Hej" }), date: new Date(when),
      signingKeys: await openpgp.readPrivateKey({ armoredKey: lasting.privateKey }),
    });
    const before = await checkSignature(openpgp, expired.publicKey, await signAt(date.getTime() + day / 2));
    expect(before).toMatchObject({ status: "valid", text: "Hej", extra: false });
    expect(await checkSignature(openpgp, expired.publicKey, await signAt(date.getTime() + 2 * day))).toEqual({ status: "invalid" });
  });

  test("accepts an older message after the key is extended, if the old signature on the key is kept", async () => {
    const day = 86_400_000;
    const userIDs = [{ name: "Test", email: "test@example.com" }];
    const date = new Date(Date.now() - 3 * day);
    const original = await makeKey({ date });
    const extended = await openpgp.reformatKey({
      privateKey: await openpgp.readPrivateKey({ armoredKey: original.privateKey }), userIDs, date: new Date(Date.now() - day), keyExpirationTime: 365 * day / 1000,
    });
    const message = await openpgp.sign({
      message: await openpgp.createCleartextMessage({ text: "Hej" }), date: new Date(date.getTime() + day),
      signingKeys: await openpgp.readPrivateKey({ armoredKey: original.privateKey }),
    });
    expect(await checkSignature(openpgp, extended.publicKey, message)).toEqual({ status: "invalid" });
    const merged = await (await openpgp.readKey({ armoredKey: original.publicKey })).update(await openpgp.readKey({ armoredKey: extended.publicKey }));
    expect(await checkSignature(openpgp, merged.armor(), message)).toMatchObject({ status: "valid", text: "Hej" });
  });

  test("reports text hidden inside the signature part", async () => {
    const signed = await sign("The real text", key.privateKey);
    for (const line of ["SEND MONEY TO X", "Comment: SEND MONEY", "SENDMONEY"]) {
      for (const changed of [signed.replace("-----BEGIN PGP SIGNATURE-----\n", `$&${line}\n`), signed.replace("-----END PGP SIGNATURE", `${line}\n$&`)]) {
        const result = await check(changed);
        if (result.status === "valid") expect(result).toMatchObject({ text: "The real text", extra: true });
      }
    }
    expect(await check(signed.replace("-----BEGIN PGP SIGNATURE-----\n", "$&Comment: SEND MONEY\n"))).toMatchObject({ status: "valid", extra: true });
  });

  test("stays fast on a huge or broken signature", async () => {
    const signed = await sign("x", key.privateKey);
    const start = performance.now();
    for (const line of ["A".repeat(90_000), `${"A".repeat(64)}\n`.repeat(1400), "=".repeat(90_000)]) await check(signed.replace("-----END PGP SIGNATURE", `${line}!\n$&`));
    expect(performance.now() - start).toBeLessThan(2000);
  });

  test("shows only the signed text and reports anything around it", async () => {
    const signed = await sign("The real text", key.privateKey);
    for (const pasted of [`Fake start\n${signed}`, `${signed}\nFake end`, `${signed}\n${await sign("Fake", other.privateKey)}`]) {
      expect(await check(pasted)).toMatchObject({ status: "valid", text: "The real text", extra: true });
    }
  });

  test("says when there is nothing it can check", async () => {
    expect(await check("Just text")).toEqual({ status: "unsigned" });
    expect(await check(await encryptText(openpgp, key.publicKey, "x"))).toEqual({ status: "unsupported" });
    expect(await check("-----BEGIN PGP SIGNED MESSAGE-----\nHash: SHA512\n\nx\n-----BEGIN PGP SIGNATURE-----\n\nbroken\n-----END PGP SIGNATURE-----")).toEqual({ status: "unreadable" });
  });
});
