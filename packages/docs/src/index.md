---
outline: deep
---

# CipherDrop

**CipherDrop** is a private note-sharing application. It encrypts notes and files in your browser, then turns them into one link that can expire, require a password, or disappear after the first read.

CipherDrop is a modified fork of [Enclosed](https://github.com/CorentinTh/enclosed), with a redesigned interface, Sink short-link integration, four-character default slugs, and optional custom slugs.

## What makes it different

- **Browser-side encryption** — AES-256-GCM encryption happens before the note is stored. CipherDrop persists only ciphertext and metadata.
- **Links that behave the way you need** — choose an expiry from one hour to one month, enable password protection, and optionally burn the note after reading.
- **Clean short links** — the displayed, copied, and QR links contain only `https://sink.example/<slug>`. CipherDrop sends Sink the complete target URL, including the decryption fragment, and sets the Sink expiration to the note TTL. Sink redirects straight to the encrypted note.
- **Fast, focused writing surface** — note settings sit in one horizontal bar above the editor, with password, expiry, burn-after-reading, and custom slug controls in one pass.
- **Private files too** — attach files and share them in the same encrypted note.
- **Built for self-hosting** — run the Node server with a filesystem volume, or adapt the Cloudflare build to your own edge deployment.

## A note on link length

A generated share link looks like:

```text
https://hughr.de/a7k2
```

`a7k2` is the four-character slug created on Sink. Sink's stored target is the complete note URL with its `#dar:<encryption-key>` fragment, so opening the clean short link performs one redirect and the browser can decrypt the note. This convenience has a deliberate security trade-off: Sink stores the decryption key in its link target, and CipherDrop handles it while creating the link. CipherDrop's note storage remains ciphertext-only, but this mode is not zero-knowledge with respect to Sink.

## Get started

- Try the live instance at [enc.hugh.fun](https://enc.hugh.fun).
- Read the project [README](https://github.com/HughRyu/CipherDrop#readme) for architecture, configuration, and deployment.
- Self-host with [Docker](./self-hosting/docker) or [Docker Compose](./self-hosting/docker-compose).

## Credits and license

CipherDrop is based on [Enclosed](https://github.com/CorentinTh/enclosed) by Corentin Thomasset and contributors. The original project and this fork are distributed under the [Apache License 2.0](https://github.com/HughRyu/CipherDrop/blob/main/LICENSE). See [NOTICE](https://github.com/HughRyu/CipherDrop/blob/main/NOTICE) for attribution and modification details.
