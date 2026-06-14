# Codex Notes

When asked to deploy this project, use `DEPLOYMENT.md` and `deploy/server.json`.

Default production target:

- URL: `https://deokjilmarket.pages.dev`
- Server IP: `34.70.67.118`
- SSH: `deokjil-market-oracle@34.70.67.118`
- Key: `deploy/keys/oracle_deokjil`
- Deploy command: `powershell -ExecutionPolicy Bypass -File scripts\deployToServer.ps1`

Do not use the legacy Docker/ubuntu deployment path unless the user specifically asks to rebuild the server. The live service is `systemd` running Next standalone from `/home/deokjil-market-oracle/deokjil-market-runtime`, with nginx proxying port 80 to port 3000.
