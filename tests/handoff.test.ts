// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
import { describe, expect, it } from 'vitest';
import {
  senderOnRequest,
  senderOnAck,
  senderOnCancel,
  senderIsDone,
  receiverOnPeer,
  receiverOnReveal,
  receiverOnSecret,
  receiverOnGone,
  receiverOnBurn,
  receiverIsDone,
} from '../src/handoff.ts';

describe('sender state machine — one-time delivery', () => {
  it('delivers exactly once, then refuses further requests (the core guarantee)', () => {
    let s = senderOnRequest('armed');
    expect(s).toEqual({ action: 'deliver', next: 'delivering' });

    // A second request while delivering must NOT re-deliver.
    s = senderOnRequest('delivering');
    expect(s.action).toBe('gone');
    expect(s.next).toBe('delivering');

    // And after it is burned, still gone.
    s = senderOnRequest('burned');
    expect(s.action).toBe('gone');
    expect(s.next).toBe('burned');
  });

  it('never delivers from composing or cancelled', () => {
    expect(senderOnRequest('composing').action).toBe('gone');
    expect(senderOnRequest('cancelled').action).toBe('gone');
  });

  it('ack burns only while delivering', () => {
    expect(senderOnAck('delivering')).toBe('burned');
    expect(senderOnAck('armed')).toBe('armed');
    expect(senderOnAck('burned')).toBe('burned');
    expect(senderOnAck('cancelled')).toBe('cancelled');
  });

  it('cancel only works before delivery begins', () => {
    expect(senderOnCancel('composing')).toBe('cancelled');
    expect(senderOnCancel('armed')).toBe('cancelled');
    // Cannot un-deliver once the secret is in flight or gone.
    expect(senderOnCancel('delivering')).toBe('delivering');
    expect(senderOnCancel('burned')).toBe('burned');
  });

  it('reports terminal states', () => {
    expect(senderIsDone('burned')).toBe(true);
    expect(senderIsDone('cancelled')).toBe(true);
    expect(senderIsDone('armed')).toBe(false);
    expect(senderIsDone('delivering')).toBe(false);
  });
});

describe('receiver state machine — reveal at most once', () => {
  it('advances connecting → ready on peer join, idempotently', () => {
    expect(receiverOnPeer('connecting')).toBe('ready');
    // A second peer must not reset an already-ready/revealed flow.
    expect(receiverOnPeer('ready')).toBe('ready');
    expect(receiverOnPeer('revealed')).toBe('revealed');
    expect(receiverOnPeer('gone')).toBe('gone');
  });

  it('requests only from ready — a double reveal fires only one request', () => {
    const first = receiverOnReveal('ready');
    expect(first).toEqual({ request: true, next: 'requesting' });
    const second = receiverOnReveal('requesting');
    expect(second).toEqual({ request: false, next: 'requesting' });
  });

  it('shows the secret exactly once', () => {
    expect(receiverOnSecret('requesting')).toEqual({ show: true, next: 'revealed' });
    // A duplicate frame after reveal is ignored.
    expect(receiverOnSecret('revealed')).toEqual({ show: false, next: 'revealed' });
    // A frame arriving before a request is ignored (defence against a push).
    expect(receiverOnSecret('ready')).toEqual({ show: false, next: 'ready' });
  });

  it('goes to gone only before the secret is revealed', () => {
    expect(receiverOnGone('ready')).toBe('gone');
    expect(receiverOnGone('requesting')).toBe('gone');
    // If we already have it, a late "gone" can't take it away.
    expect(receiverOnGone('revealed')).toBe('revealed');
    expect(receiverOnGone('burned')).toBe('burned');
  });

  it('burns only a revealed secret', () => {
    expect(receiverOnBurn('revealed')).toBe('burned');
    expect(receiverOnBurn('ready')).toBe('ready');
    expect(receiverOnBurn('requesting')).toBe('requesting');
  });

  it('reports terminal states', () => {
    expect(receiverIsDone('burned')).toBe(true);
    expect(receiverIsDone('gone')).toBe(true);
    expect(receiverIsDone('revealed')).toBe(false);
    expect(receiverIsDone('connecting')).toBe(false);
  });
});
