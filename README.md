<p align="center">
  <img src="packages/app-client/public/og-image.png" alt="CipherDrop — private notes, sealed with a link" width="100%">
</p>

<h1 align="center">CipherDrop</h1>

<p align="center">
  <strong>Private notes, sealed with a link.</strong><br>
  Encrypted notes and files that can expire, require a password, vanish after reading, and travel as one clean short link.
</p>

CipherDrop is a self-hostable fork of [Enclosed](https://github.com/CorentinTh/enclosed). It builds on Enclosed's browser-side encryption and adds a redesigned interface, Sink-powered clean short links, four-character default slugs, custom slugs, synchronized link expiry, and a fresh mint-paper visual system.

## Highlights

- **Browser-side encryption** — notes and attached files are encrypted with AES-256-GCM before the note is stored.
- **Encrypted note storage** — CipherDrop stores the note as ciphertext. For clean Sink links, the decryption fragment is included in the target URL forwarded to Sink, so Sink can perform a single-hop redirect without exposing a long URL in the composer or clipboard.
- **Private by default** — optional password protection, expiry from one hour to one month, and burn-after-reading.
- **Clean short links** — CipherDrop creates a four-character slug on Sink by default, or uses a custom slug. The displayed link, copied link, and QR code contain only `https://sink.example/<slug>`.
- **Synchronized expiry** — when a note has a TTL, CipherDrop sets Sink's link `expiration` to the same expiry timestamp, so the short link expires together with the note.
- **Polished composer and reader** — horizontal note settings above the editor, live slug validation, password strength controls, QR sharing, attachments, and responsive light/dark themes.
- **Multi-language UI** — 17 locales, with complete English, Simplified Chinese, and Traditional Chinese copy for the new interface.
- **Self-host friendly** — one Node.js server and a filesystem data directory, or adapt the included Cloudflare build.

## How it works

1. The browser generates a random encryption key and encrypts the note locally.
2. The browser sends the encrypted payload together with the local `#<flags>:<key>` fragment to CipherDrop.
3. CipherDrop stores the ciphertext under a generated note ID.
4. If Sink short links are enabled, CipherDrop builds the complete target `https://your-instance/<noteId>#<flags>:<key>`, sets `expiration` from the note TTL when present, and asks Sink to create the short link.
5. CipherDrop returns only the clean short link, such as `https://s.example/56`. The composer displays and copies that URL without appending a fragment. If Sink is unavailable, the browser falls back to the original long note URL.
6. When the recipient opens the short link, Sink redirects directly to the complete target URL, including the fragment. The browser decrypts the note locally.

Because the fragment is part of Sink's stored target URL, Sink can read the decryption key. CipherDrop's backend also handles the fragment while building the short-link request, although it stores only ciphertext. This is the deliberate trade-off that makes a clean four-character short link possible: it is encrypted-at-rest storage, not zero-knowledge with respect to Sink. If you need the key never to reach Sink, do not use the built-in short-link mode.

## Short links with Sink

CipherDrop integrates with a self-hosted [Sink](https://github.com/ccbikai/Sink) instance through Sink's server API.

- **Default slug:** four random characters from Sink's URL-safe alphabet.
- **Custom slug:** enter one in **Note settings → Custom slug**. Slugs are lowercased, limited to letters, digits, and single hyphens, and capped at 64 characters.
- **Taken slug:** CipherDrop retries with a generated four-character slug and shows a notice in the success view.
- **Expiry:** when a note has a TTL, the Sink link receives the same Unix-second expiration timestamp. Notes with no expiration produce Sink links without expiration. Burn-after-reading removes the note earlier than its TTL, while the Sink link expires at the original TTL.
- **Sink unavailable:** note creation still succeeds and the success view falls back to the original long note URL, which includes the fragment.
- **Secret handling:** `SHORT_LINK_SINK_SITE_TOKEN` is read only by the CipherDrop server and is never included in public configuration or browser bundles.

Enable it with:

```env
PUBLIC_INSTANCE_URL=https://your-cipherdrop.example.com
SHORT_LINK_SINK_BASE_URL=https://s.example.com
SHORT_LINK_SINK_SITE_TOKEN=your-sink-site-token
```

> Use plain Sink redirects for these links. Do not enable Sink password protection, cloaking, or reverse proxying on the generated links, since those modes may intercept the single-hop redirect and prevent the fragment from reaching CipherDrop.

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

- Treat the complete note link as the secret: anyone with the short link and optional password can decrypt the note.
- For Sink-powered notes, the decryption fragment is stored in Sink's target URL. Protect the Sink site token, Sink database/backups, and CipherDrop server access accordingly.
- The encryption key is still generated in the browser and CipherDrop cannot decrypt notes from its stored ciphertext alone. During short-link creation the complete URL passes through the CipherDrop server to Sink; CipherDrop does not persist the key alongside the note.
- Configure `AUTHENTICATION_JWT_SECRET` and user password hashes with real secrets in production.
- CipherDrop has no separate administrator role or admin dashboard. `AUTHENTICATION_USERS` is a simple allowlist of accounts that may sign in and create notes; reading a private note still requires its full URL including the local decryption key.
- Per-account upload limits are optional and keyed by login email, e.g. `NOTES_USER_UPLOAD_LIMITS=pub@hugh.fun=128mb`. The browser checks note text UTF-8 bytes plus attachment bytes before encrypting. Because encrypted payload length is the server-side observable, CipherDrop also enforces a matching encrypted-payload ceiling that includes a small allowance for serialization overhead. Accounts without an override keep the global `NOTES_MAX_ENCRYPTED_PAYLOAD_LENGTH` limit.
- Sink's `SINK_SITE_TOKEN` is an administrative credential for the Sink service, not a CipherDrop user role. Keep it server-side.
- TTL-backed Sink links expire at the note's expiry timestamp. Burn-after-reading deletes the note before its TTL, but Sink is not notified of the read event, so the link itself remains until the TTL passes.
- Self-hosted instances should run behind HTTPS.

## License and attribution

CipherDrop is a modified fork of **Enclosed**, originally created by Corentin Thomasset and contributors.

- Original project: <https://github.com/CorentinTh/enclosed>
- Original author: Corentin Thomasset — <https://corentin.tech>
- CipherDrop fork modifications: Copyright © 2026 HughRyu and CipherDrop contributors.

Both the original work and this fork are licensed under the **Apache License, Version 2.0**. The full license text is preserved unchanged in [LICENSE](LICENSE). See [NOTICE](NOTICE) for attribution and modification details.

The redesigned interface bundles the **Manrope** and **Newsreader** variable fonts under the SIL Open Font License 1.1. Their license texts are included in [licenses/](licenses/) and summarized in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

CipherDrop is an independent fork and is not endorsed by the Enclosed authors. The names, marks, and logos of the original Enclosed project remain the property of their respective owners; CipherDrop does not use the original Enclosed brand assets as its own identity.
