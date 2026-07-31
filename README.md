# burnwell

**Send a password, API key or recovery phrase device-to-device over a one-time encrypted channel — read once, then burned, with nothing stored on any server.**

Live: https://burnwell.benrichardson.dev

---

## what it is

Burnwell is the safe answer to "how do I send someone a password?". You type a
secret — a Wi-Fi password, an API key, a crypto recovery phrase, a temp login —
and it is handed **straight from your browser to the recipient's**, end-to-end
encrypted, shown exactly once, and then burned. Nothing is ever written to a
server, encrypted or otherwise.

The convenient options are all wrong for a secret. Email and chat keep a
permanent copy in two inboxes and on a provider's servers. The "paste your secret
into a website that emails a link" services (privnote, onetimesecret) do work,
but they store your ciphertext on *their* server until it's read — you're
trusting them not to peek, log, or get breached. Burnwell removes the middleman
entirely: the secret only exists inside the two browsers, travels directly
peer-to-peer, and is gone the moment it's read.

The deliberate trade is that both people must be online at the same moment —
there's no server holding the secret for later. That's exactly what lets Burnwell
store nothing, anywhere.

## how it works

1. **Compose.** The sender types the secret (masked toggle, char count that
   reveals nothing) and an optional non-sensitive label. Burnwell mints a random
   room id and a four-word passphrase — both live only in the link's `#hash`,
   which browsers never send to a server.
2. **Share.** The sender sends the burn link (copy / Web Share / QR) and reads
   the four Short-Authentication-String words to the recipient. Two link modes:
   - **Full link** — the passphrase rides in the link. Simplest.
   - **Split** — the link carries only the room id; the passphrase is read aloud
     out-of-band, so the link alone is useless to an interceptor.
3. **Connect + verify.** Both browsers find each other via public nostr relays
   (used once, for the passphrase-encrypted handshake only), then open a direct
   WebRTC data channel. Both sides show the same four words; if they match, no
   impostor is in the middle.
4. **Reveal, once.** The recipient presses *Reveal*. The secret is sealed with
   AES-GCM-256, sent over the channel, decrypted, and shown once to copy.
5. **Burn.** The recipient's acknowledgement triggers the burn: the secret is
   wiped from the sender's tab and the room is torn down. A second device that
   opens the link afterwards gets *already delivered & burned* — a one-time link
   opens once.

### the one-time-delivery guarantee

The single-use rule is a small pure state machine (`src/handoff.ts`), unit-tested
exhaustively. The sender is `armed` → releases the secret to the **first**
verified requester → `delivering` → `burned` on ack; any further request is
answered with `gone`, never re-delivered. The receiver reveals at most once. The
guarantee is provable by test rather than asserted.

### wire format

The secret rides as the raw payload of a versioned envelope
(`[version | uint32 headerLen | headerJSON | secret bytes]`) whose header carries
only a timestamp and the optional label — **never the secret**. That plaintext is
sealed as one AES-GCM blob and framed as `[iv(12) | ciphertext]`. Envelope and
frame codecs are pure and unit-tested end-to-end.

## browser APIs used

- **WebRTC data channel** (via trystero, nostr strategy) — the secret travels
  directly browser-to-browser, DTLS-encrypted, with no server in its path.
- **trystero (nostr)** — zero-backend peer discovery + signalling over public
  relays; the passphrase encrypts the handshake so a relay sees only ciphertext.
- **Web Crypto** — PBKDF2-SHA-256 → 32-byte room secret → AES-GCM-256 key; a
  deterministic, symmetric four-word SAS via SHA-256.
- **Clipboard / Web Share (level 2) / qrcode** — deliver the link and let the
  recipient copy the revealed secret.
- **Service Worker** (vite-plugin-pwa) — installable PWA + offline app shell.

## security / privacy model

**Protected**
- The secret exists as plaintext only inside the two browser tabs; it's
  DTLS-encrypted on the wire and additionally AES-GCM-256 sealed with a
  passphrase-derived key. No server is ever in its path.
- One-time delivery to exactly one verified recipient, then burned. Nothing
  remains on either device.
- The passphrase lives only in the link's hash — and in split mode is never
  transmitted at all.
- No account, no cookies, no third-party fonts, nothing stored server-side.

**Not protected**
- Both parties must be online simultaneously — there is no store-and-forward.
- Whoever holds the full link first could receive the secret before the intended
  recipient. Defences: split mode makes the link alone useless, the four-word SAS
  catches a live man-in-the-middle, and one-time delivery turns a theft into a
  visible failure for the real recipient.
- Public nostr relays learn an ephemeral room id and that two browsers connect;
  the handshake is encrypted. Your IP is visible to the peer and the public STUN
  server. A symmetric-NAT pair with no relay may fail to connect (we won't run a
  TURN relay — it would be a backend).
- Once revealed, the secret is on the recipient's device; burn means *Burnwell*
  keeps no copy, not that the recipient can't.

**Trust model**
- The static site bundle (hash-pinned by the GitHub Pages deploy) and the TLS
  chain to it.
- The public nostr relays + STUN server (encrypted handshake only).
- A Cloudflare Web Analytics beacon (anonymous page views, no cookies); the
  feedback widget (only if you open it and press Send). Your secret is never sent
  to either.

## stack

- Vite 6 + vanilla TypeScript
- trystero (WebRTC/nostr), qrcode
- Vitest for unit tests (47 tests across crypto, the envelope, the room/link
  handling, and the one-time-delivery state machine)
- GitHub Pages for hosting, deployed via GitHub Actions

No runtime dependencies beyond trystero + qrcode. No cookies, no fingerprinting,
no third-party fonts. Anonymous, cookie-less page-view counts via Cloudflare Web
Analytics — no personal data, no cross-site tracking.

## local development

```bash
npm install
npm run dev      # vite dev server on :5173
npm test         # run vitest suite
npm run build    # produce dist/ for deploy
npm run preview  # serve dist/ locally
```

## deploying

A push to `main` triggers `.github/workflows/deploy.yml`, which runs tests,
builds, and deploys `dist/` to GitHub Pages. The custom domain is set via
`public/CNAME` — point a `CNAME` DNS record for `burnwell.benrichardson.dev` at
`ben-gy.github.io`.

## license

[GNU Affero General Public License v3.0 or later](./LICENSE), with an attribution
requirement added under section 7(b) — see [ADDITIONAL-TERMS.md](./ADDITIONAL-TERMS.md).

In short: you may run, modify, redistribute and even sell this, but if you
distribute it — or run a modified version where other people can reach it — you
have to publish your source under the same licence and keep the attribution. A
separate commercial licence without those obligations is available on request:
<hi@ben.gy>.

Third-party components keep their own licences — see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
