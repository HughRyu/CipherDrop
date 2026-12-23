<script setup>
import { data } from '../data/configuration.data.ts'
</script>

# Self-Host Configuration

Configuring your self-hosted instance of CipherDrop allows you to customize the application to better suit your environment and requirements. This guide covers the key environment variables you can set to control various aspects of the application, including port settings, security options, and storage configurations.

## Environment Variables

CipherDrop is configured primarily through environment variables. Below is a list of the available variables, along with their descriptions and default values.

<div v-html="data" />

## Optional: Sink short links

CipherDrop can return a short link from a self-hosted [Sink](https://github.com/ccbikai/Sink) instance immediately after a note is created. Configure all three variables to enable it:

```bash
PUBLIC_INSTANCE_URL=https://cipherdrop.example.com
SHORT_LINK_SINK_BASE_URL=https://s.example.com
SHORT_LINK_SINK_SITE_TOKEN=your-sink-site-token
```

`SHORT_LINK_SINK_SITE_TOKEN` is Sink's `SINK_SITE_TOKEN` and is used only by the CipherDrop server. Do not expose it through public build variables or commit it to the repository.

The browser keeps the CipherDrop encryption key in the URL hash fragment, removes it from the URL sent to CipherDrop, and appends it to the returned short link. The server sends Sink only the keyless note URL. This keeps the key away from both servers and relies on the browser preserving the original fragment across Sink's redirect. Use ordinary Sink redirects for these links; do not enable Sink password protection, cloaking, or reverse proxying for them.

By default, each note gets a random four-character slug from Sink's URL-safe alphabet, and the note composer also lets the sender enter a custom slug. Custom slugs are lowercased and limited to letters, digits, and single hyphens. If a requested slug is already taken, CipherDrop retries with a generated four-character slug and tells the sender in the success view. If Sink is unavailable, note creation still succeeds and CipherDrop falls back to the original long link. Links created in Sink are not deleted automatically when the note expires or is read.

## Optional: Native HTTPS Configuration

If you want to use HTTPS without a reverse proxy, you can set the `SERVER_USE_HTTPS` environment variable to `true` and provide the necessary certificate and key files.

You can either use a single PFX file or separate key and certificate files. If you use separate files, you can provide the `SERVER_HTTPS_KEY`, `SERVER_HTTPS_CERT`, and `SERVER_HTTPS_CA` environment variables. If you use a PFX file, you can provide the `SERVER_HTTPS_PFX` and `SERVER_HTTPS_PASSPHRASE` environment variables.

To generate the necessary key and certificate files, you can use the following command:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -subj '/CN=localhost' -keyout private-key.pem -out certificate.pem
```

And if you want to generate a PFX file, you can use the following command:

```bash
openssl pkcs12 -certpbe AES-256-CBC -export -out test_cert.pfx -inkey private-key.pem -in certificate.pem -passout pass:sample
```

## Applying Configuration Changes

To apply your configuration changes, ensure that you have exported the environment variables in your shell or included them in your environment configuration file. Then, restart your CipherDrop instance to apply the changes.

For Docker deployments, you can pass the environment variables directly when running the container:

```bash
docker run \
    -d --name cipherdrop \
    --restart unless-stopped \
    -p 8787:8787 \
    -v /path/to/local/data:/app/.data \
    -e SERVER_CORS_ORIGINS="https://example.com" \
    cipherdrop:local
```

## Next Steps

Once your instance is configured, you can proceed to explore advanced deployment options or set up monitoring to ensure your CipherDrop instance runs smoothly. For a more complex setup, consider using [Docker Compose](./docker-compose) or deploying on a cloud provider.
