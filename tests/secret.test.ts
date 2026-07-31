// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
import { describe, expect, it } from 'vitest';
import {
  encodeSecret,
  decodeSecret,
  packFrame,
  unpackFrame,
  describeSecret,
  IV_LEN,
  ENVELOPE_VERSION,
} from '../src/secret.ts';

describe('secret envelope', () => {
  it('round-trips a labelled secret', () => {
    const bytes = encodeSecret({ at: 1000, label: 'AWS root key' }, 'AKIA-super-secret');
    const { header, secret } = decodeSecret(bytes);
    expect(secret).toBe('AKIA-super-secret');
    expect(header.label).toBe('AWS root key');
    expect(header.at).toBe(1000);
  });

  it('round-trips a secret without a label', () => {
    const bytes = encodeSecret({ at: 5 }, 'hunter2');
    const { header, secret } = decodeSecret(bytes);
    expect(secret).toBe('hunter2');
    expect(header.label).toBeUndefined();
  });

  it('round-trips unicode + multi-line secrets', () => {
    const s = 'zöë\nline two 🔥\ttab';
    const { secret } = decodeSecret(encodeSecret({ at: 0 }, s));
    expect(secret).toBe(s);
  });

  it('never puts the secret in the header JSON', () => {
    const bytes = encodeSecret({ at: 0, label: 'label' }, 'THE-SECRET-VALUE');
    const view = new DataView(bytes.buffer);
    const headerLen = view.getUint32(1, false);
    const headerJson = new TextDecoder().decode(bytes.subarray(5, 5 + headerLen));
    expect(headerJson).not.toContain('THE-SECRET-VALUE');
  });

  it('handles an empty secret', () => {
    const { secret } = decodeSecret(encodeSecret({ at: 0 }, ''));
    expect(secret).toBe('');
  });

  it('throws on a truncated buffer', () => {
    expect(() => decodeSecret(new Uint8Array(3))).toThrow();
  });

  it('throws on a header that overruns the buffer', () => {
    const bytes = encodeSecret({ at: 0 }, 'x');
    const bad = bytes.slice(0, 6); // keep version + length, drop the body
    expect(() => decodeSecret(bad)).toThrow();
  });

  it('throws on an unsupported version', () => {
    const bytes = encodeSecret({ at: 0 }, 'x');
    bytes[0] = ENVELOPE_VERSION + 9;
    expect(() => decodeSecret(bytes)).toThrow(/version/);
  });
});

describe('wire frame', () => {
  it('packs and unpacks iv + ciphertext', () => {
    const iv = new Uint8Array(IV_LEN).fill(7);
    const cipher = new Uint8Array([1, 2, 3, 4, 5]);
    const frame = packFrame(iv, cipher);
    expect(frame.length).toBe(IV_LEN + 5);
    const back = unpackFrame(frame);
    expect(Array.from(back.iv)).toEqual(Array.from(iv));
    expect(Array.from(back.cipher)).toEqual([1, 2, 3, 4, 5]);
  });

  it('rejects a wrong-length iv', () => {
    expect(() => packFrame(new Uint8Array(4), new Uint8Array(1))).toThrow();
  });

  it('rejects a frame shorter than the iv', () => {
    expect(() => unpackFrame(new Uint8Array(IV_LEN - 1))).toThrow();
  });
});

describe('describeSecret', () => {
  it('counts characters and bytes (ascii)', () => {
    expect(describeSecret('hunter2')).toEqual({ chars: 7, bytes: 7 });
  });

  it('counts code points, not UTF-16 units, and byte length separately', () => {
    const d = describeSecret('🔥'); // 1 code point, 4 UTF-8 bytes
    expect(d.chars).toBe(1);
    expect(d.bytes).toBe(4);
  });
});
