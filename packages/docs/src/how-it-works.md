---
outline: deep
---

# How It Works

CipherDrop encrypts note content in the browser, stores ciphertext in CipherDrop, and can return a clean Sink short link that redirects to the complete encrypted-note URL.

## 1. Create and encrypt locally

You enter note text, optional files, and an optional password. CipherDrop generates a random base key in the browser. When a password is present, PBKDF2-SHA-256 derives a master key from the base key and password. The note is encrypted with AES-256-GCM and the master key.

The browser builds the decryption fragment:

```text
#<flags>:<base-key>
```

## 2. Store the encrypted note

The browser sends the ciphertext and metadata to CipherDrop. CipherDrop assigns a note ID and stores the encrypted payload. For TTL notes it also stores an expiration timestamp.

## 3. Create the clean short link

When Sink short links are enabled, the browser also sends the locally generated fragment with the note creation request. CipherDrop builds the full target:

```text
https://enc.hugh.fun/<noteId>#<flags>:<base-key>
```

CipherDrop asks Sink to create a link whose target is that complete URL. When the note has a TTL, CipherDrop sets Sink's `expiration` to the same expiry timestamp as the note. Sink returns a clean URL such as `https://hughr.de/56`.

The composer displays, copies, and encodes in QR only that clean short URL. No fragment is appended in the browser.

## 4. Open and decrypt

When the recipient opens `https://hughr.de/56`, Sink responds with a redirect to the complete CipherDrop target URL. The browser follows the redirect, extracts the base key from the URL fragment, optionally derives the master key using the entered password, fetches the ciphertext using the note ID, and decrypts the note locally.

## Security properties and trade-offs

- CipherDrop's persisted note record contains encrypted content, not plaintext or the decryption key.
- The decryption fragment is included in Sink's stored target URL, and CipherDrop handles it while creating the short link. Sink's database, backups, and administrators can therefore recover the decryption key and read the note.
- Protect CipherDrop and Sink with HTTPS, restrict the Sink site token, and protect Sink's storage and backups.
- Anyone with the complete short link (and the note password, when set) can read the note.
- When a note expires, Sink stops resolving a TTL-backed short link at the same time. Burn-after-reading removes the note earlier, but the Sink link remains until its configured TTL expires.
- If Sink is unavailable, CipherDrop still creates the note and returns the original long URL with the fragment as a fallback.
