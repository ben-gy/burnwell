# Tool Plan: Burnwell

## Overview
- **Name:** Burnwell
- **Repo name:** burnwell
- **Tagline:** Send a password, API key or recovery phrase device-to-device over a one-time encrypted channel — read once, then burned, with nothing ever stored on any server.

## Problem It Solves
You need to send someone a secret — a Wi-Fi password, an API key, a seed phrase, a one-time login — and every convenient option is wrong. Email and chat keep a permanent copy in two inboxes and on a provider's servers. The "paste your secret into a website that emails a link" services (privnote, onetimesecret) do work, but they store your ciphertext on *their* server until it's read, and you're trusting them not to peek, log, or get breached. Burnwell removes the middleman entirely: the secret only ever exists inside the two browsers, travels directly device-to-device, is shown to the recipient exactly once, and is then burned — nothing is ever written to any server, anywhere, at any point.

## Why This Must Be Client-Side
- **Zero-storage privacy:** the whole value proposition is that the secret is *never at rest on a server*. A backend that stored the ciphertext (even briefly, even "encrypted") would be exactly the thing we're replacing.
- **Sensitive-data handling:** passwords, keys and recovery phrases are the highest-stakes payload; the honest answer is "it never leaves your two devices".
- **No-account friction:** you send someone a link, they open it, done — no sign-up on either side.

## Browser APIs / Libraries Used
| API / Library | What it does for us | Fallback if unsupported |
|---------------|----------------------|-------------------------|
| WebRTC data channel (via trystero) | Direct browser-to-browser transfer of the encrypted secret, DTLS on the wire, no server in the path | N/A — hard requirement; a symmetric-NAT pair may fail (stated in Threat Model) |
| trystero (nostr strategy) | Zero-backend peer discovery + signalling over public nostr relays; the passphrase encrypts the handshake | N/A |
| Web Crypto (PBKDF2 + AES-GCM-256 + SHA-256) | Derive the key from the passphrase, seal the secret, derive the four-word SAS | N/A — hard requirement |
| Clipboard API | Recipient copies the revealed secret; sender copies the link | Manual select |
| Web Share API (level 2) | Share the burn link from mobile | Copy button |
| qrcode | Encode the burn link as a QR for phone-to-phone hand-off | Link text |
| Service Worker (vite-plugin-pwa) | Installable PWA + offline app shell | Works online without it |

## Workflow (input → process → output)
1. **Sender** types the secret (masked) + an optional label, presses *Create burn link*. A random room id + four-word passphrase are minted (both live only in the URL `#hash`). The sender shares the link out-of-band and reads the four SAS words to the recipient.
2. **Recipient** opens the link, connects peer-to-peer, both sides see the identical four words. Recipient verifies them and presses *Reveal secret*, which pulls the secret over the encrypted channel.
3. **Output:** recipient sees the secret once and copies it (their artefact). The recipient's `ack` triggers the sender's **burn** — the secret is wiped from the sender's tab, the room is torn down, and the sender sees a *Delivered & burned* receipt (their artefact + proof it's gone). A second device that opens the same link after delivery gets *already delivered & burned*.

## Non-Goals
- **No store-and-forward.** Both people must be online at the same moment. That is the deliberate price of never storing anything on a server — stated plainly in the UI.
- No file secrets in v1 (text secrets only — passwords, keys, phrases, codes).
- No account, no history, no "sent secrets" list ever.
- No claim to control the recipient's device — once revealed on their screen, it's theirs (they can copy/screenshot). Burn guarantees *Burnwell* keeps no copy, not that the human doesn't.

## Target Audience
Anyone who has typed "how to send a password securely" into a search box: a developer handing a teammate an API key, an IT admin sending a temp login, someone giving a family member the Wi-Fi password or a crypto recovery phrase. Mixed technical level, often mildly stressed about a leak, frequently one person on a laptop and one on a phone.

## Style Direction
**Tone:** calm, secure, deliberate — a tool you trust with a secret.
**Colour palette:** near-black surface with a single warm ember accent (amber → orange). The warmth ties to the burn metaphor and reads as "handle with care" without being alarmist; dark signals a security tool.
**UI density:** spacious — one secret field, one primary action, lots of breathing room. No dashboard.
**Dark/light theme:** dark (security/creative audience).
**Reference tools for feel:** Dropwell (our own), 1Password's share-link sheet, onetimesecret (but calmer and without their server).

## Technical Architecture
- **Stack:** Vanilla TypeScript + Vite. Single linear flow with a small state machine — no need for React.
- **Key libraries:** trystero (nostr), qrcode.
- **Worker strategy:** main-thread only. The payload is a short string; AES-GCM on a password-sized string is instant, so a worker would add complexity for no benefit. (Reuses the fleet's proven crypto/room/eventlog modules verbatim.)
- **Storage:** none. Not even preferences that could reveal a secret. `localStorage` used only for the "reveal warning seen" boolean and last-used link mode — never any secret.

## Privacy & Trust Model
**Protected**
- The **secret** exists only as plaintext inside the two browser tabs. It travels over a direct WebRTC data channel (DTLS on the wire) and is additionally sealed in AES-GCM-256 with a key derived from the passphrase. No server ever sees it, encrypted or otherwise.
- The **passphrase** encrypts the signalling handshake and derives the AES key + the four SAS words. It lives only in the link's hash (or, in split mode, is never transmitted at all — read aloud out-of-band).
- **One-time delivery:** the sender releases the secret to exactly one recipient — the first to verify and request it — then burns it. Nothing is stored on either device after delivery.
- No account, no cookies, no third-party fonts, nothing written server-side.

**Not protected**
- **Both parties must be online simultaneously** — there's no server to hold the secret for later. This is a feature (zero storage), not a bug, but it's a real usability constraint.
- Whoever holds the **full link (with the passphrase in it) first** could connect and receive the secret before the intended recipient. Mitigations: **split mode** (link carries only the room; you read the passphrase aloud separately), the **four-word SAS** catches a live man-in-the-middle, and one-time delivery means a thief's success would make the real recipient's attempt fail — a visible alarm.
- Public **nostr relays** learn an ephemeral room id and that two browsers are connecting; the handshake is encrypted so they can't read it. Your **IP** is visible to the peer and the public STUN server (inherent to P2P). A symmetric-NAT pair with no relay may fail to connect (we won't run a TURN relay — it would be a backend).
- Once revealed, the secret is on the **recipient's device**; they can copy or screenshot it. Burn means Burnwell keeps no copy.

**Trust surface**
- The static site bundle (hash-pinned by the GitHub Pages deploy) and the TLS chain to it.
- The public nostr signalling relays + STUN server (encrypted handshake only; never carry the secret).
- A Cloudflare Web Analytics beacon (anonymous page views, no cookies, no fingerprinting; your secret is never sent to it).
- The feedback widget (only if you open it and press Send).

## UX Required Surfaces
- Secret input surface (masked textarea, reveal-while-typing toggle, optional label, char count that reveals nothing).
- Determinate connect/transfer status with a live SAS panel.
- Event log drawer (Dropwell pattern) with in-drawer × and Escape.
- How-It-Works modal (illustrated steps).
- Privacy (threat model) modal — header button labelled "Privacy".
- About modal with benrichardson.dev + lab.benrichardson.dev + source.
- Output delivery: copy-to-clipboard (recipient's secret), copy/Web Share/QR (sender's link), a *Delivered & burned* receipt.
- Keyboard: Escape closes modals/drawer, Enter/⌘Enter creates the link.
- Sticky footer with benrichardson.dev + lab backlink.
- Installable PWA + offline shell.
