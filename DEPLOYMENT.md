# Deokjil Market Deployment

This file is intentionally explicit so a future Codex chat can deploy without asking for SSH details.

## Production Server

- Public URL: `https://deokjilmarket.pages.dev`
- Server IP: `34.70.67.118`
- SSH target: `deokjil-market-oracle@34.70.67.118`
- Private key: `deploy/keys/oracle_deokjil`
- Public key label: `deokjil-market-oracle`
- Runtime directory: `/home/deokjil-market-oracle/deokjil-market-runtime`
- systemd service: `deokjil-market`
- External port: `80` through nginx
- Internal app port: `3000`

Do not deploy with the old Docker flow unless the server is intentionally rebuilt. The current production flow is:

1. Build locally with `npm run build`.
2. Package `.next/standalone`, `.next/static`, and `public`.
3. Upload the package over SSH.
4. Replace the runtime directory while preserving server `.env` and `data/dev.db`.
5. Restart `deokjil-market.service`.

## One-Command Deploy

From this project directory:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deployToServer.ps1
```

The script has defaults for the current server. It also accepts overrides:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deployToServer.ps1 -ServerIp 34.70.67.118 -User deokjil-market-oracle
```

## Manual SSH Checks

```powershell
$key = Resolve-Path deploy\keys\oracle_deokjil
ssh -i $key deokjil-market-oracle@34.70.67.118 "sudo systemctl status deokjil-market --no-pager -l"
ssh -i $key deokjil-market-oracle@34.70.67.118 "curl -I http://127.0.0.1:3000"
```

Public verification:

```powershell
curl.exe -I https://deokjilmarket.pages.dev
```

## Important

- `http://34.70.67.118:3000` is expected to fail externally.
- Use `https://deokjilmarket.pages.dev` for public access through Cloudflare Pages. The Oracle server IP remains `34.70.67.118` and keeps running the real Next.js app, SQLite database, uploads, and crawler.
- Keep the server `.env`; it contains production secrets.
- Keep `data/dev.db`; it contains production data.

## Email Verification

Signup email verification uses SMTP values from the server `.env`:

```env
EMAIL_VERIFICATION_SECRET="long-random-secret"
SITE_NAME="덕질마켓"
SMTP_PROVIDER_ORDER="naver,gmail"
NAVER_SMTP_USER="sender@naver.com"
NAVER_SMTP_PASSWORD="naver-password-or-app-password"
NAVER_SMTP_FROM="덕질마켓 <sender@naver.com>"
GMAIL_SMTP_USER="sender@gmail.com"
GMAIL_SMTP_PASSWORD="gmail-app-password"
GMAIL_SMTP_FROM="덕질마켓 <sender@gmail.com>"
```

`SMTP_PROVIDER_ORDER` controls fallback order. For example, `naver,gmail` tries Naver first and Gmail second. The legacy `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` values still work if `default` is included in the order.

Without these values, `/api/auth/email-verification` returns an error instead of silently creating an account.

## Cloudflare Pages Proxy

The `deokjilmarket.pages.dev` hostname is served by a tiny Cloudflare Pages Worker in `cloudflare-pages-proxy/`. It proxies traffic to the Oracle server so the full Node.js app, SQLite data, uploads, and Playwright crawler keep working on the VM.

Deploy the proxy after logging in to Cloudflare:

```powershell
npx wrangler login
npx wrangler pages deploy cloudflare-pages-proxy --project-name=deokjilmarket
```
