// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
//
// The `trystero/nostr` subpath re-exports `@trystero-p2p/nostr` but ships a thin
// `.d.mts`; re-declare the two symbols we import so they are fully typed.
declare module 'trystero/nostr' {
  import type { Room, BaseRoomConfig, JoinRoomCallbacks } from '@trystero-p2p/core';
  export const joinRoom: (config: BaseRoomConfig, roomId: string, callbacks?: JoinRoomCallbacks) => Room;
  export const selfId: string;
}
