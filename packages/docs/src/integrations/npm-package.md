# Workspace libraries

CipherDrop keeps its reusable encryption and note logic in two workspace packages:

- `@cipherdrop/crypto` — cross-runtime AES-GCM and PBKDF2 primitives for Node.js and browsers.
- `@cipherdrop/lib` — create, encrypt, store, fetch, and decrypt notes.

::: info Local workspace packages
These packages are renamed for the CipherDrop fork and are not yet published to npm under the `@cipherdrop` scope. Build them from the monorepo.
```bash
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build
```
:::

## Example

```ts
import { createNote } from '@cipherdrop/lib';

const { noteUrl } = await createNote({
  content: 'Hello, World!',
  ttlInSeconds: 3600,
  deleteAfterReading: true,
});

console.log(noteUrl);
```

The encryption key is embedded in the returned URL's hash fragment and never sent to the server.

## License

Apache License 2.0. See `LICENSE` and `NOTICE` in the repository root.
