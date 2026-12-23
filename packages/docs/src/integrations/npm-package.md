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

When using `createNote` directly, the encryption key is embedded in the returned URL's hash fragment and is not sent as part of that library call. CipherDrop's web composer separately sends the fragment when Sink short links are enabled so the clean Sink redirect can deliver the complete target to the recipient.

## License

Apache License 2.0. See `LICENSE` and `NOTICE` in the repository root.
