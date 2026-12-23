# @cipherdrop/crypto

Cross-runtime cryptography primitives shared by CipherDrop's client and server. The package exposes the same API over Node.js `crypto` and browsers' Web Crypto / SubtleCrypto, covering AES-GCM encryption and PBKDF2 key derivation.

## Development

```bash
pnpm --filter @cipherdrop/crypto build
pnpm --filter @cipherdrop/crypto test:unit
```

## License and attribution

Apache License 2.0. See the repository [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE). Derived from Enclosed by Corentin Thomasset and contributors.
