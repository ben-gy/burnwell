// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
import { describe, expect, it } from 'vitest';
import { fmtBytes, fmtChars, fmtClock } from '../src/format.ts';

describe('fmtBytes', () => {
  it('formats byte magnitudes', () => {
    expect(fmtBytes(0)).toBe('0 B');
    expect(fmtBytes(512)).toBe('512 B');
    expect(fmtBytes(1536)).toBe('1.5 KB');
    expect(fmtBytes(1024 * 1024)).toBe('1.0 MB');
  });
  it('handles invalid input', () => {
    expect(fmtBytes(-1)).toBe('—');
    expect(fmtBytes(NaN)).toBe('—');
  });
});

describe('fmtChars', () => {
  it('pluralises correctly', () => {
    expect(fmtChars(0)).toBe('0 characters');
    expect(fmtChars(1)).toBe('1 character');
    expect(fmtChars(24)).toBe('24 characters');
  });
});

describe('fmtClock', () => {
  it('zero-pads HH:MM:SS', () => {
    const d = new Date(2026, 0, 1, 4, 6, 9);
    expect(fmtClock(d)).toBe('04:06:09');
  });
});
