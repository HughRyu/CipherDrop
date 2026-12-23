---
outline: deep
---

# CipherDrop

**CipherDrop** is a private note-sharing application. It encrypts notes and files in your browser, then turns them into one link that can expire, require a password, or disappear after the first read.

CipherDrop is a modified fork of [Enclosed](https://github.com/CorentinTh/enclosed), with a redesigned interface, Sink short-link integration, four-character default slugs, and optional custom slugs.

## What makes it different

- **Zero-knowledge by design** — AES-256-GCM encryption happens before the note leaves the browser. The decryption key lives in the URL hash fragment and is never sent to CipherDrop or Sink.
- **Links that behave the way you need** — choose an expiry from one hour to one month, enable password protection, and optionally burn the note after reading.
- **Short links, without leaking the key** — CipherDrop asks Sink to shorten only the keyless note URL. The browser appends the key fragment after the redirect URL is returned.
- **Fast, focused writing surface** — note settings sit in one horizontal bar above the editor, with password, expiry, burn-after-reading, and custom slug controls in one pass.
- **Private files too** — attach files and share them in the same encrypted note.
- **Built for self-hosting** — run the Node server with a filesystem volume, or adapt the Cloudflare build to your own edge deployment.

## A note on link length

A generated link looks like:

```text
https://hughr.de/a7k2#dar:<encryption-key>
```

`a7k2` is the four-character slug created on Sink. Everything after `#` is the local decryption key. That fragment must stay in the link for the recipient to decrypt the note, so it is intentionally never sent to either server.

## Get started

- Try the live instance at [enc.hugh.fun](https://enc.hugh.fun).
- Read the project [README](https://github.com/HughRyu/CipherDrop#readme) for architecture, configuration, and deployment.
- Self-host with [Docker](./self-hosting/docker) or [Docker Compose](./self-hosting/docker-compose).

## Credits and license

CipherDrop is based on [Enclosed](https://github.com/CorentinTh/enclosed) by Corentin Thomasset and contributors. The original project and this fork are distributed under the [Apache License 2.0](https://github.com/HughRyu/CipherDrop/blob/main/LICENSE). See [NOTICE](https://github.com/HughRyu/CipherDrop/blob/main/NOTICE) for attribution and modification details.
