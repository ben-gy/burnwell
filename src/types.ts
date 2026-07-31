// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
/** Shared types. */

/** A parsed burn-link invite (room id, optional passphrase). */
export interface Invite {
  room: string;
  pass?: string;
}

/** One line in the event-log drawer. */
export interface LogEntry {
  ts: number;
  kind: 'good' | 'warn' | 'bad' | 'info' | 'xfer';
  text: string;
}

/**
 * The role this tab is playing. A tab is a sender when it created the link, or a
 * receiver when it opened one.
 */
export type Role = 'sender' | 'receiver';

/**
 * Sender lifecycle. `composing` → `armed` (link created, waiting) → `delivering`
 * (a verified receiver requested it, secret in flight) → `burned` (receiver
 * acked; secret wiped, room torn down). `cancelled` if the sender aborts first.
 */
export type SenderState = 'composing' | 'armed' | 'delivering' | 'burned' | 'cancelled';

/**
 * Receiver lifecycle. `connecting` → `ready` (peer present, SAS shown, awaiting
 * reveal) → `requesting` (reveal pressed, secret requested) → `revealed`
 * (secret shown once) → `burned` (cleared from this screen). `gone` if the
 * sender reports the secret was already delivered to someone else.
 */
export type ReceiverState =
  | 'connecting'
  | 'ready'
  | 'requesting'
  | 'revealed'
  | 'gone'
  | 'burned';

/** Header connection status dot. */
export type Status = 'idle' | 'waiting' | 'connected' | 'delivered' | 'error';
