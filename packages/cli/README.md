# CipherDrop CLI

Command-line client for [CipherDrop](https://enc.hugh.fun) — create and open end-to-end encrypted notes from a terminal.

> The CLI lives in this fork's workspace as `@cipherdrop/cli`. Build it locally until a package release is published.

## Build locally

```bash
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build
pnpm --filter @cipherdrop/cli build
node packages/cli/bin/cipherdrop.mjs --help
```

## Usage

```bash
# Create a note
cipherdrop create "Hello, World!"
cat file.txt | cipherdrop create --stdin

# Attach files and enable security options
cipherdrop create --file notes.txt --deleteAfterReading --password "secret" --ttl 3600 "Hello"

# Read a note
cipherdrop view <note-url>
```

The default instance is `https://enc.hugh.fun`. Point the CLI at another CipherDrop server with:

```bash
cipherdrop config set instance-url https://your-cipherdrop.example.com
```

## License

Apache License 2.0. See the repository [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE). The CLI is derived from the original Enclosed project by Corentin Thomasset.
