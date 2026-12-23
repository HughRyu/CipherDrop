# Contributing to CipherDrop

Thanks for helping improve CipherDrop. CipherDrop is a modified fork of [Enclosed](https://github.com/CorentinTh/enclosed); please keep upstream attribution and license notices intact when contributing.

## Reporting issues

Open an issue in the [CipherDrop issue tracker](https://github.com/HughRyu/CipherDrop/issues). Include steps to reproduce, expected behavior, actual behavior, and whether Sink short links are enabled.

## Pull requests

- Target the `main` branch from a focused feature branch.
- Keep each pull request small and atomic.
- Add or update tests for behavior changes.
- Update documentation and locale files when user-facing copy changes.
- Make sure TypeScript, lint, tests, and builds pass before opening the PR.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

## Development setup

```bash
git clone https://github.com/HughRyu/CipherDrop.git
cd CipherDrop
pnpm install
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/lib build
```

Run the API and client in separate terminals:

```bash
pnpm --filter @cipherdrop/app-server dev:node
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

## Translations

Locale files live in `packages/app-client/src/locales`. New keys are added to `en.json` first. English falls back automatically for untranslated keys. Keep keys sorted consistently with the existing files.

## Documentation

The VitePress documentation source is in `packages/docs`.

```bash
pnpm --filter @cipherdrop/docs dev
pnpm --filter @cipherdrop/docs build
```

## License

By contributing, you agree that your contributions are licensed under the Apache License 2.0, consistent with [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
