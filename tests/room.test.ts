// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
import { describe, expect, it } from 'vitest';
import {
  generateRoomId,
  generatePassphrase,
  buildInviteUrl,
  parseInvite,
  normalizePass,
  isValidRoomId,
} from '../src/room.ts';

describe('room identity', () => {
  it('generates a room id of the requested length from the safe alphabet', () => {
    for (let i = 0; i < 5000; i++) {
      const id = generateRoomId(12);
      expect(id).toHaveLength(12);
      expect(id).toMatch(/^[abcdefghijkmnpqrstuvwxyz23456789]+$/);
      expect(isValidRoomId(id)).toBe(true);
    }
  });

  it('generates a passphrase of N hyphenated words', () => {
    const p = generatePassphrase(4);
    expect(p.split('-')).toHaveLength(4);
    expect(p).toMatch(/^[a-z]+(-[a-z]+){3}$/);
  });
});

describe('burn-link URLs', () => {
  it('builds a full link with the passphrase in the hash', () => {
    const url = buildInviteUrl('https://burnwell.benrichardson.dev/', 'abc123', 'amber-cedar', true);
    expect(url).toContain('#');
    const parsed = parseInvite(url);
    expect(parsed).toEqual({ room: 'abc123', pass: 'amber-cedar' });
  });

  it('builds a split link with no passphrase', () => {
    const url = buildInviteUrl('https://burnwell.benrichardson.dev/', 'abc123', 'amber-cedar', false);
    expect(url).not.toContain('amber-cedar');
    const parsed = parseInvite(url);
    expect(parsed).toEqual({ room: 'abc123', pass: undefined });
  });

  it('strips an existing hash from the base before appending', () => {
    const url = buildInviteUrl('https://burnwell.benrichardson.dev/#room=old&pass=old', 'new1', 'newpass', true);
    expect(url).toContain('room=new1');
    expect(url).not.toContain('old');
  });

  it('parses a raw hash string', () => {
    expect(parseInvite('#room=zzz9&pass=word-word')).toEqual({ room: 'zzz9', pass: 'word-word' });
  });

  it('rejects an invalid or missing room', () => {
    expect(parseInvite('#pass=only')).toBeNull();
    expect(parseInvite('#room=bad!chars')).toBeNull();
    expect(parseInvite('')).toBeNull();
    expect(parseInvite('#room=ab')).toBeNull(); // too short
  });
});

describe('helpers', () => {
  it('normalises a typed passphrase', () => {
    expect(normalizePass('  amber   cedar  otter ')).toBe('amber cedar otter');
  });

  it('validates room ids', () => {
    expect(isValidRoomId('abcd')).toBe(true);
    expect(isValidRoomId('ab')).toBe(false);
    expect(isValidRoomId('has space')).toBe(false);
    expect(isValidRoomId('a'.repeat(65))).toBe(false);
  });
});
