# Deokjil Market Server Deploy

This folder is for running the app on an always-on Ubuntu server.

## Quick Start

Upload the project or `dist/deokjil-market-deploy.zip` to the server, unzip it, then run:

```bash
chmod +x deploy/install-ubuntu.sh
sudo ./deploy/install-ubuntu.sh
```

Edit `.env` before sharing the site publicly:

```env
ADMIN_SESSION_SECRET="long-random-secret"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="change-this-password"
```

Then restart:

```bash
sudo docker compose up -d --build
```

The app runs at:

```text
http://SERVER_IP:3000
```

Data is stored in `data/dev.db`.
