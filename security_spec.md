# SkinMatch AI Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId`.
2. Listing `/users` is strictly denied to prevent user enumeration.
3. No email, phone, or address PII is stored in Firestore profile documents.
4. `uid` and `createdAt` on `/users/{userId}` are immutable after creation; `updatedAt` must always equal `request.time`.
5. A `ProductScan` document at `/users/{userId}/scans/{scanId}` can only be read, listed, created, or deleted by the verified owner (`request.auth.uid == userId` and `resource.data.userId == request.auth.uid`).
6. Product scans are immutable snapshots (`update` is denied).
7. No base64 image blobs are permitted inside Firestore documents.
8. All document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Cross-user profile read**: User B attempts `get /users/userA`.
2. **User directory scrape**: User A attempts `list /users`.
3. **Unverified email write**: Token with `email_verified: false` attempts `set /users/userA`.
4. **UID spoofing on profile create**: User A creates `/users/userA` with `{ uid: "userB", ... }`.
5. **Ghost / shadow field injection**: User A creates `/users/userA` with `{ role: "admin", ... }`.
6. **Client timestamp forgery**: User A creates `/users/userA` with `createdAt: Timestamp(2020-01-01)`.
7. **Skin type enum poisoning**: User A updates `/users/userA` with `savedSkinType: "Alien"`.
8. **Immutable field tampering**: User A updates `/users/userA` changing `createdAt` or `uid`.
9. **Cross-user scan list**: User B attempts `list /users/userA/scans`.
10. **Scan userId spoofing**: User A creates `/users/userA/scans/s1` with `userId: "userB"`.
11. **Out-of-range match score**: User A creates `/users/userA/scans/s1` with `matchScore: 999`.
12. **Unbounded array / ID poisoning**: User A creates `/users/userA/scans/<150-char-id>` or `goodIngredients` with 20 items.
