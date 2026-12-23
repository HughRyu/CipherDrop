<p align="center">
  <img src="packages/app-client/public/og-image.png" alt="CipherDrop — private notes, sealed with a link" width="100%">
</p>

<h1 align="center">CipherDrop</h1>

<p align="center">
  <strong>Private notes, sealed with a link.</strong><br>
  End-to-end encrypted notes and files that can expire, require a password, vanish after reading, and travel as one short link.
</p>

CipherDrop is a self-hostable fork of [Enclosed](https://github.com/CorentinTh/enclosed). It keeps Enclosed's zero-knowledge encryption model and adds a redesigned interface, Sink-powered short links, four-character default slugs, custom slugs, and a fresh mint-paper visual system.

## Highlights

- **End-to-end encryption** — notes and attached files are encrypted in the browser with AES-256-GCM before being sent to the server.
- **Zero-knowledge storage** — the server stores only ciphertext and metadata. The decryption key stays in the URL hash fragment and never reaches CipherDrop or Sink.
- **Private by default** — optional password protection, expiry from one hour to one month, and burn-after-reading.
- **Real short links** — CipherDrop creates a four-character slug on Sink by default, or uses a custom slug supplied in the composer.
- **Key-safe shortening** — only the keyless note URL is sent to Sink; the browser appends the encryption fragment after the short link comes back.
- **Polished composer and reader** — horizontal note settings above the editor, live slug validation, password strength controls, QR sharing, attachments, and responsive light/dark themes.
- **Multi-language UI** — 17 locales, with complete English, Simplified Chinese, and Traditional Chinese copy for the new interface.
- **Self-host friendly** — one Node.js server and a filesystem data directory, or adapt the included Cloudflare build.

## How it works

1. The browser generates a random encryption key and encrypts the note locally.
2. The encrypted payload is sent to CipherDrop and stored under a generated note ID.
3. The share URL is assembled in the browser as `https://your-instance/<noteId>#<flags>:<key>`.
4. If Sink short links are enabled, the browser sends only the keyless note URL to CipherDrop. The server asks Sink to create a link and returns the short URL.
5. The browser appends the original `#<flags>:<key>` fragment to the short URL.
6. When the recipient opens the short link, Sink redirects to the keyless note URL and the browser preserves the fragment. Decryption happens locally.

The fragment is never included in HTTP requests. The encryption key is held by the URL and the recipient's browser, not by either server.

## Short links with Sink

CipherDrop integrates with a self-hosted [Sink](https://github.com/ccbikai/Sink) instance through Sink's server API.

- **Default slug:** four random characters from Sink's URL-safe alphabet.
- **Custom slug:** enter one in **Note settings → Custom slug**. Slugs are lowercased, limited to letters, digits, and single hyphens, and capped at 64 characters.
- **Taken slug:** CipherDrop retries with a generated four-character slug and shows a notice in the success view.
- **Sink unavailable:** note creation still succeeds and the success view falls back to the original long link.
- **Secret handling:** `SHORT_LINK_SINK_SITE_TOKEN` is read only by the CipherDrop server and is never included in public configuration or browser bundles.

Enable it with:

```env
PUBLIC_INSTANCE_URL=https://your-cipherdrop.example.com
SHORT_LINK_SINK_BASE_URL=https://s.example.com
SHORT_LINK_SINK_SITE_TOKEN=your-sink-site-token
```

> Use plain Sink redirects for these links. Do not enable Sink password protection, cloaking, or reverse proxying on the generated links, since those modes may not preserve the URL fragment.

## Quick start with Docker

```bash
git clone https://github.com/HughRyu/CipherDrop.git
cd CipherDrop
docker compose up -d --build
```

Open [http://localhost:8787](http://localhost:8787). Note data is stored in the `cipherdrop-data` volume. See [Docker installation](packages/docs/src/self-hosting/docker.md) and [Docker Compose](packages/docs/src/self-hosting/docker-compose.md) for updates, persistence, and rootless builds.

## Local development

Requirements: Node.js 22+ and pnpm 12.15.0.

```bash
pnpm install

# Build workspace libraries first
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build

# Terminal 1 — API server on http://localhost:8787
pnpm --filter @cipherdrop/app-server dev:node

# Terminal 2 — Vite client on http://localhost:3000
pnpm --filter @cipherdrop/app-client dev
```

Useful checks:

```bash
pnpm --filter @cipherdrop/app-server typecheck
pnpm --filter @cipherdrop/app-client typecheck
pnpm --filter @cipherdrop/app-server lint
pnpm --filter @cipherdrop/app-client lint
pnpm --filter @cipherdrop/app-server test
pnpm --filter @cipherdrop/app-client test:unit
```

## Configuration

CipherDrop is configured with environment variables. Commonly used variables:

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Node server port | `8787` |
| `STORAGE_DRIVER_FS_LITE_PATH` | Directory for encrypted note files | `./.data` |
| `SERVER_API_ROUTES_TIMEOUT_MS` | API request timeout | `5000` |
| `NOTES_MAX_ENCRYPTED_PAYLOAD_LENGTH` | Maximum encrypted note payload | 50 MiB |
| `NOTES_USER_UPLOAD_LIMITS` | Per-account raw upload limits before encryption, e.g. `pub@hugh.fun=128mb`; overrides the global payload limit for that account | empty |
| `PUBLIC_IS_AUTHENTICATION_REQUIRED` | Require login to create notes | `false` |
| `AUTHENTICATION_JWT_SECRET` | JWT signing secret for authenticated instances | `change-me` |
| `AUTHENTICATION_USERS` | Comma-separated `email:bcrypt-hash` users | empty |
| `PUBLIC_DEFAULT_NOTE_TTL_SECONDS` | Default note lifetime | `3600` |
| `PUBLIC_DEFAULT_DELETE_NOTE_AFTER_READING` | Burn after reading by default | `false` |
| `PUBLIC_IS_SETTING_NO_EXPIRATION_ALLOWED` | Allow never-expiring notes | `true` |
| `PUBLIC_INSTANCE_URL` | Public origin used to build note URLs (required for Sink links) | empty |
| `SHORT_LINK_SINK_BASE_URL` | Sink instance base URL | empty |
| `SHORT_LINK_SINK_SITE_TOKEN` | Sink site token, server-side only | empty |

The complete reference is generated from the configuration schema in [configuration.md](packages/docs/src/self-hosting/configuration.md).

## Project structure

```text
packages/
  app-client/          SolidJS UI — composer, login, reader, QR sharing
  app-server/          Hono API — notes, auth, config, Sink integration
  crypto/              Cross-runtime AES-GCM / PBKDF2 primitives
  lib/                 Client SDK for creating, encrypting, and storing notes
  cli/                 Command-line client
  docs/                VitePress documentation source
  deploy-cloudflare/   Cloudflare Pages build adapter
```

The main fork-specific code lives in:

- `packages/app-server/src/modules/short-links/` — four-character slug generation, Sink API calls, collision handling.
- `packages/app-client/src/modules/notes/pages/create-note.page.tsx` — horizontal settings bar, custom slug validation, and success view.
- `packages/app-client/src/app.css` — CipherDrop design tokens, typography, glow, motion, and dark theme.

## Security notes

- Treat the complete note URL as the secret: anyone with the link and optional password can decrypt the note.
- The encryption key is encoded in the URL fragment. CipherDrop cannot recover notes without it.
- Configure `AUTHENTICATION_JWT_SECRET` and user password hashes with real secrets in production.
- CipherDrop has no separate administrator role or admin dashboard. `AUTHENTICATION_USERS` is a simple allowlist of accounts that may sign in and create notes; reading a private note still requires its full URL including the local decryption key.
- Per-account upload limits are optional and keyed by login email, e.g. `NOTES_USER_UPLOAD_LIMITS=pub@hugh.fun=128mb`. The browser checks note text UTF-8 bytes plus attachment bytes before encrypting. Because the server only sees ciphertext, it enforces a matching encrypted-payload ceiling that includes a small allowance for serialization overhead. Accounts without an override keep the global `NOTES_MAX_ENCRYPTED_PAYLOAD_LENGTH` limit.
- Sink's `SINK_SITE_TOKEN` is an administrative credential for the Sink service, not a CipherDrop user role. Keep it server-side.
- Sink links created for notes are not automatically removed when a note expires or is read. They continue to redirect to an expired or missing note and reveal no note content.
- Self-hosted instances should run behind HTTPS.

## License and attribution

CipherDrop is a modified fork of **Enclosed**, originally created by Corentin Thomasset and contributors.

- Original project: <https://github.com/CorentinTh/enclosed>
- Original author: Corentin Thomasset — <https://corentin.tech>
- CipherDrop fork modifications: Copyright © 2026 HughRyu and CipherDrop contributors.

Both the original work and this fork are licensed under the **Apache License, Version 2.0**. The full license text is preserved unchanged in [LICENSE](LICENSE). See [NOTICE](NOTICE) for attribution and modification details.

The redesigned interface bundles the **Manrope** and **Newsreader** variable fonts under the SIL Open Font License 1.1. Their license texts are included in [licenses/](licenses/) and summarized in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

CipherDrop is an independent fork and is not endorsed by the Enclosed authors. The names, marks, and logos of the original Enclosed project remain the property of their respective owners; CipherDrop does not use the original Enclosed brand assets as its own identity.
