# Cloudflare Pages Proxy

This folder deploys `deokjilmarket.pages.dev` as a thin Cloudflare Pages Worker.

It proxies all traffic to the Oracle VM at `http://34.70.67.118` so the real Next.js server, SQLite database, uploaded images, email verification, admin crawler, and trade chat features continue to run on the server.

Deploy:

```powershell
npx wrangler login
npx wrangler pages deploy cloudflare-pages-proxy --project-name=deokjilmarket
```
