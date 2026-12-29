# Encrypted messages (PGP)

[`/pgp`](https://sinabastani.dev/pgp) lets anyone send Sina a message that only Sina can read. Contact links to it.

## How it works

There are two keys that belong together:

| Key | Where it is | What it does |
| --- | --- | --- |
| Public | On the site, for everyone | Locks messages to Sina, and checks Sina's signatures |
| Private | Only on Sina's computer, behind a passphrase, plus a backup | Opens those messages, and makes signatures |

1. A visitor writes a message on `/pgp` and presses "Encrypt". Their browser locks it with the public key. Nothing is sent to the site.
2. They copy the result, a block that starts with `-----BEGIN PGP MESSAGE-----`, and paste it into a normal email.
3. Sina opens it with the private key. Nobody else can, not even the sender.

**Not hidden:** who wrote, when, and the email's subject.

## When a message arrives

It comes as a normal email to the contact address, with the block in it.

1. Copy the whole block, including the lines with dashes.
2. In a terminal:

   ```bash
   pbpaste | gpg --decrypt | tr -d '\000-\010\013-\037\177'
   ```

3. Type the passphrase. The message appears in the terminal and isn't saved anywhere.

The `tr` part removes invisible control codes. Anyone can write to you, and such codes could change what your terminal shows.

Good to know:

- **You don't know who wrote it.** Anyone can use the public key, so a name in the message proves nothing. Be careful with links and requests, as with any email.
- **Your reply isn't encrypted by itself.** Don't quote the secret part in a normal reply. To answer in secret, ask for the sender's public key, compare its fingerprint with them, and then:

  ```bash
  gpg --import their-key.asc
  pbpaste | gpg --armor --encrypt -r their@address | pbcopy   # copy your text first; the result replaces it
  ```

| Problem | Meaning |
| --- | --- |
| `No secret key` | It was locked with another key. Ask them to use the one on `/pgp` |
| `Inappropriate ioctl for device` | gpg can't ask for the passphrase. Run `export GPG_TTY=$(tty)` and try again |
| `no valid OpenPGP data found` | Part of the block is missing, or the email app changed it. Copy again, or ask for it as an attached text file |

## Proving that a message is from Sina

```bash
pbpaste | gpg --local-user 9C1B222141973ACF828E354BA863D67175E2BC5D --clearsign | pbcopy   # copy your text first; the signed version replaces it
```

Send the result as plain text. The other person pastes all of it under "Did this really come from me?" on `/pgp`. It doesn't hide the text; it only
shows who wrote it and that nobody changed it.

## Looking after the key

- **Never share the private key.** Not in this repo, a chat, an email or with an agent. A file with `PRIVATE KEY` in it is the private one.
- **Keep offline or in a password manager:** the private key's backup, its passphrase, and the revocation file from `~/.gnupg/openpgp-revocs.d/`.
- **Publish the fingerprint on the GitHub profile too.** `/pgp` tells visitors to compare it there, because the site alone can't prove its own key.

  ```text
  9C1B 2221 4197 3ACF 828E 354B A863 D671 75E2 BC5D
  ```

### Extend it

**Before 27 December 2028.** A GitHub Action (`.github/workflows/key-reminder.yml`) opens an issue 60 days before.

The fingerprint stays the same. After the expiry date the tool on `/pgp` switches itself off.

```bash
gpg --quick-set-expire 9C1B222141973ACF828E354BA863D67175E2BC5D 2y
gpg --quick-set-expire 9C1B222141973ACF828E354BA863D67175E2BC5D 2y '*'
gpg --import src/content/pgp/public-key.asc
gpg --armor --export 9C1B222141973ACF828E354BA863D67175E2BC5D > src/content/pgp/public-key.asc
```

Run these from the repo folder. The second line extends the part that encrypts. The third puts back the key's old dates next to the new ones; without it, `/pgp`
would answer "No" to messages signed before today. A test checks this. Then update the date in `tests/pgp.test.ts` and deploy.

### If it is lost or stolen

1. Import the revocation file. gpg puts a colon in front of its first dashes, so it can't be used by accident; remove that first.

   ```bash
   gpg --import the-revocation-file.rev
   ```

2. Export the key again, as above, and deploy. The page then says the key is no longer valid. Two tests in
   `tests/pgp.test.ts` fail now, which is right. Until the new key is in, expect `revoked: true` in the first, and
   `.rejects.toThrow()` instead of `.resolves.toBeDefined()` in "still accepts messages signed since the day it was made".
3. Make a new key and replace the file, the fingerprint in `tests/pgp.test.ts` and here, and the one on GitHub. Undo the two
   test changes and update the expiry date there.
4. Keep the old private key if you still have it. Old messages open only with that one.

## In the code

- `src/content/pgp/public-key.asc` is the only place the key is stored. `/pgp`, `/pgp.asc` and the fingerprint all come from it. The build stops if it holds a private key.
- The tool uses [OpenPGP.js](https://github.com/openpgpjs/openpgpjs) (LGPL-3.0, unchanged, exact version). It loads when someone uses the tool, and on no other page.
- `/pgp` has a stricter security policy than the rest of the site and no speed measuring, so links to it must be plain `<a>` links.
- Don't promise more on the page than it does. It can't protect against a browser extension, an infected computer, or someone who controls the site.
