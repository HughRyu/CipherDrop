---
outline: deep
---

# Docker Installation

CipherDrop ships with a production Dockerfile. Build the image from source so the running container always matches the fork and its short-link integration.

## Prerequisites

- Docker Engine with BuildKit support
- Git

## Build the image

```bash
git clone https://github.com/HughRyu/CipherDrop.git
cd CipherDrop
docker build -t cipherdrop:local .
```

The build produces the SolidJS client and the bundled Node server, then copies both into a small Node.js Alpine runtime image.

## Run CipherDrop

Mount `/app/.data` to keep notes across container replacements:

```bash
docker run -d \
  --name cipherdrop \
  --restart unless-stopped \
  -p 8787:8787 \
  -v cipherdrop-data:/app/.data \
  cipherdrop:local
```

Open `http://localhost:8787`.

### Useful commands

```bash
docker logs -f cipherdrop
docker restart cipherdrop
docker stop cipherdrop
docker rm cipherdrop
```

Removing the container does not remove the `cipherdrop-data` volume.

## Update CipherDrop

```bash
git pull
docker build -t cipherdrop:local .
docker stop cipherdrop
docker rm cipherdrop
# Run the docker run command again with the existing cipherdrop-data volume.
```

## Rootless image

A rootless runtime stage is available in `Dockerfile.rootless`:

```bash
docker build -f Dockerfile.rootless -t cipherdrop:local-rootless .
docker run -d \
  --name cipherdrop \
  --restart unless-stopped \
  -p 8787:8787 \
  -v cipherdrop-data:/app/.data \
  --user "$(id -u):$(id -g)" \
  cipherdrop:local-rootless
```

## Next steps

Continue with [Docker Compose](./docker-compose), or configure password protection, expiry, and Sink short links in [Configuration](./configuration).
