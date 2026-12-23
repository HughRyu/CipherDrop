# Docker Compose Installation

The repository includes a `docker-compose.yml` that builds CipherDrop locally and persists note data in a named volume.

## Start CipherDrop

```bash
git clone https://github.com/HughRyu/CipherDrop.git
cd CipherDrop
docker compose up -d --build
```

Open `http://localhost:8787`.

## What the Compose file defines

- **build** — builds the local `Dockerfile` from this repository.
- **image: cipherdrop:local** — tags the locally built image.
- **container_name: cipherdrop** — gives the container a stable name.
- **ports: 8787:8787** — exposes the app on the host.
- **volumes: cipherdrop-data:/app/.data** — persists notes and settings.
- **restart: unless-stopped** — restarts the container automatically.

## Manage the service

```bash
docker compose logs -f cipherdrop
docker compose restart cipherdrop
docker compose down
```

`docker compose down` removes the container and network but keeps the `cipherdrop-data` volume.

## Update CipherDrop

```bash
git pull
docker compose up -d --build
```

The existing volume is reused automatically.

## Add environment settings

Edit the `environment` section under `cipherdrop` in `docker-compose.yml`, then recreate the service:

```bash
docker compose up -d --build
```

See [Configuration](./configuration) for the complete environment variable reference, including Sink short links.
