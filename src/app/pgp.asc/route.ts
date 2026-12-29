import { getPgpKey } from "../(site)/data/pgpKey";

export const dynamic = "force-static";

/** The public key as a file. `security.txt` points here. */
export async function GET(): Promise<Response> {
  return new Response(`${(await getPgpKey()).armored}\n`, {
    headers: {
      "Content-Type": "application/pgp-keys",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
