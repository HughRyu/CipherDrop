# CipherDrop CLI

The CipherDrop workspace includes a command-line client for creating and reading end-to-end encrypted notes.

::: info Workspace package
The CLI is currently a workspace package (`@cipherdrop/cli`). Build it from this repository until a public package release is announced.
```bash
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build
pnpm --filter @cipherdrop/cli build
node packages/cli/bin/cipherdrop.mjs --help
```
:::

## Create a note

```bash
cipherdrop create "Hello, World!"
cat file.txt | cipherdrop create --stdin

cipherdrop create \
  --file notes.txt \
  --deleteAfterReading \
  --password "my-password" \
  --ttl 3600 \
  "This is a secure message."
```

## View a note

```bash
cipherdrop view <note-url>
cipherdrop view --password "my-password" <note-url>
```

## Instance configuration

The default instance is `https://enc.hugh.fun`. To use another CipherDrop server:

```bash
cipherdrop config set instance-url https://your-cipherdrop.example.com
```

## Attribution

The CLI is derived from the original Enclosed project by Corentin Thomasset and is licensed under Apache 2.0.
