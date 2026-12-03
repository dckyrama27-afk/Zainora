# Security Specification — Desa Harmoni

## 1. Data Invariants
1. `/users/{userId}`: Only the verified owner (`request.auth.uid == userId` and `email_verified == true`) can read or write their own profile containing email PII.
2. `/invites/{inviteCode}`: Only authenticated verified users can create an invite pointing to a world they own (`get(/worlds/{worldId}).ownerId == request.auth.uid`). `list` queries are denied to prevent invite enumeration; `get` is permitted for verified users who already know the code.
3. `/worlds/{worldId}`: `ownerId` and `createdAt` are immutable. Only verified members (`request.auth.uid in resource.data.memberIds`) can read/list or save updates. Joining as `guestId` is only permitted when `mode == 'coop'`, `existing().guestId == ''`, and `incoming().memberIds == [existing().ownerId, request.auth.uid]`.
4. `/worlds/{worldId}/players/{slotId}`: Access is gated by `get(/worlds/$(worldId))` verifying membership (`request.auth.uid in world.data.memberIds`). A player can only write a state document where `incoming().uid == request.auth.uid`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1`.
2. Verified user `u2` reading `/users/u1` (PII leak).
3. User `u1` creating `/users/u1` with `email_verified == false`.
4. User `u2` listing `/invites` to scrape all active world invite codes.
5. User `u2` creating `/invites/HACK99` pointing to `u1`'s world.
6. User `u2` reading `/worlds/w1` when `u2` is not in `memberIds`.
7. User `u2` updating `/worlds/w1` to overwrite `ownerId` to `u2`.
8. User `u2` joining `/worlds/w1` when `mode == 'solo'` or `guestId` is already occupied.
9. User `u1` injecting a ghost field `isAdmin: true` in `/worlds/w1` (Shadow Update).
10. User `u1` injecting a 50KB string into `world.name` (Resource Poisoning).
11. User `u1` updating `/worlds/w1` with client-forged `createdAt != existing().createdAt`.
12. Non-member `u3` writing `/worlds/w1/players/p2` to hijack Player 2's coins or coordinates.
