# @cipherdrop/lib

Core client library for creating, encrypting, storing, fetching, and decrypting CipherDrop notes. It runs in browsers and Node.js and is used by the web client and CLI.

> This workspace package belongs to the CipherDrop fork. Publish it under your own npm scope before documenting an npm install command.

## Usage

```ts
import { createNote } from '@cipherdrop/lib';

const { noteUrl } = await createNote({
  content: 'Hello, World!',
  password: 'optional-password',
  ttlInSeconds: 3600,
  deleteAfterReading: true,
  clientBaseUrl: 'https://enc.hugh.fun',
});

console.log(noteUrl);
```

The encryption key is returned as part of `noteUrl`'s hash fragment and is never sent to the server.

## Development

```bash
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build
pnpm --filter @cipherdrop/lib test:unit
```

## License and attribution

Apache License 2.0. See the repository [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE). Derived from Enclosed by Corentin Thomasset and contributors.
