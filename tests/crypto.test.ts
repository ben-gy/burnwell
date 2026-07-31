// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
import { describe, expect, it } from 'vitest';
import {
  deriveSecretKey,
  deriveSasWords,
  deriveFingerprint,
  encryptBytes,
  decryptBytes,
} from '../src/crypto.ts';

const enc = new TextEncoder();

describe('crypto — secret encryption', () => {
  it('round-trips a secret', async () => {
    const key = await deriveSecretKey('amber-cedar-otter-quartz', 'room123');
    const data = enc.encode('correct horse battery staple');
    const { iv, cipher } = await encryptBytes(key, data);
    const out = await decryptBytes(key, iv, cipher);
    expect(new TextDecoder().decode(out)).toBe('correct horse battery staple');
  });

  it('fails to decrypt with the wrong key', async () => {
    const a = await deriveSecretKey('pass-one', 'room123');
    const b = await deriveSecretKey('pass-two', 'room123');
    const { iv, cipher } = await encryptBytes(a, enc.encode('secret'));
    await expect(decryptBytes(b, iv, cipher)).rejects.toBeTruthy();
  });

  it('fails to decrypt when the room salt differs', async () => {
    const a = await deriveSecretKey('same-pass', 'roomA');
    const b = await deriveSecretKey('same-pass', 'roomB');
    const { iv, cipher } = await encryptBytes(a, enc.encode('secret'));
    await expect(decryptBytes(b, iv, cipher)).rejects.toBeTruthy();
  });

  it('handles an empty secret', async () => {
    const key = await deriveSecretKey('p', 'r');
    const { iv, cipher } = await encryptBytes(key, new Uint8Array(0));
    const out = await decryptBytes(key, iv, cipher);
    expect(out.length).toBe(0);
  });

  it('handles a large (1 MB) payload', async () => {
    const key = await deriveSecretKey('p', 'r');
    // getRandomValues caps at 65536 bytes/call, so fill the buffer in chunks.
    const big = new Uint8Array(1024 * 1024);
    for (let off = 0; off < big.length; off += 65536) {
      crypto.getRandomValues(big.subarray(off, off + 65536));
    }
    const { iv, cipher } = await encryptBytes(key, big);
    const out = await decryptBytes(key, iv, cipher);
    expect(out).toEqual(big);
  });

  it('uses a fresh IV each time (no nonce reuse)', async () => {
    const key = await deriveSecretKey('p', 'r');
    const a = await encryptBytes(key, enc.encode('x'));
    const b = await encryptBytes(key, enc.encode('x'));
    expect(Array.from(a.iv)).not.toEqual(Array.from(b.iv));
  });
});

describe('crypto — SAS + fingerprint', () => {
  it('derives four words deterministically and symmetrically', async () => {
    const a = await deriveSasWords('amber-cedar-otter-quartz', 'room123');
    const b = await deriveSasWords('amber-cedar-otter-quartz', 'room123');
    expect(a).toHaveLength(4);
    expect(a).toEqual(b);
    expect(a.every((w) => typeof w === 'string' && w.length > 0)).toBe(true);
  });

  it('a different passphrase yields different words', async () => {
    const a = await deriveSasWords('pass-one', 'room123');
    const b = await deriveSasWords('pass-two', 'room123');
    expect(a).not.toEqual(b);
  });

  it('a different room yields different words (blocks a bridged relay)', async () => {
    const a = await deriveSasWords('same', 'roomA');
    const b = await deriveSasWords('same', 'roomB');
    expect(a).not.toEqual(b);
  });

  it('fingerprint is deterministic and 16 hex chars', async () => {
    const a = await deriveFingerprint('p', 'r');
    const b = await deriveFingerprint('p', 'r');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
  });
});
