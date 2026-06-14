param(
  [string]$ServerIp = "34.70.67.118",
  [string]$User = "deokjil-market-oracle",
  [string]$RuntimeDir = "/home/deokjil-market-oracle/deokjil-market-runtime",
  [string]$ServiceName = "deokjil-market",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$keyPath = Join-Path $projectRoot "deploy\keys\oracle_deokjil"
$archivePath = Join-Path $projectRoot "dist\deokjil-market-runtime.tar.gz"
$target = "${User}@${ServerIp}"
$sshOptions = @("-i", $keyPath, "-o", "StrictHostKeyChecking=accept-new")

if (-not (Test-Path $keyPath)) {
  throw "SSH private key not found: $keyPath"
}

if (-not $SkipBuild) {
  powershell -ExecutionPolicy Bypass -File (Join-Path $projectRoot "scripts\prepareRuntimePackage.ps1")
} elseif (-not (Test-Path $archivePath)) {
  throw "Runtime package not found: $archivePath"
}

Write-Host "Checking SSH target $target..."
ssh @sshOptions $target "echo connected"

Write-Host "Uploading runtime package..."
scp @sshOptions $archivePath "${target}:~/deokjil-market-runtime-new.tar.gz"

$remoteCommandTemplate = @'
set -euo pipefail

RUNTIME_DIR="__RUNTIME_DIR__"
SERVICE_NAME="__SERVICE_NAME__"
SERVICE_USER="__SERVICE_USER__"
NEW_DIR="$HOME/deokjil-market-runtime-new"
BACKUP_DIR="$HOME/deokjil-market-runtime-backup-$(date +%Y%m%d-%H%M%S)"
PACKAGE="$HOME/deokjil-market-runtime-new.tar.gz"
DB_URL="file:__RUNTIME_DIR__/data/dev.db"

rm -rf "$NEW_DIR"
mkdir -p "$NEW_DIR"
tar -xzf "$PACKAGE" -C "$NEW_DIR" --strip-components=1

if [ -f "$RUNTIME_DIR/.env" ]; then
  cp "$RUNTIME_DIR/.env" "$NEW_DIR/.env"
fi

if [ -d "$RUNTIME_DIR/data" ]; then
  rm -rf "$NEW_DIR/data"
  cp -a "$RUNTIME_DIR/data" "$NEW_DIR/data"
fi

if [ -d "$RUNTIME_DIR/public/uploads" ]; then
  mkdir -p "$NEW_DIR/public"
  rm -rf "$NEW_DIR/public/uploads"
  cp -a "$RUNTIME_DIR/public/uploads" "$NEW_DIR/public/uploads"
fi

if [ -f "$RUNTIME_DIR/server.log" ]; then
  cp "$RUNTIME_DIR/server.log" "$NEW_DIR/server.log"
fi

DB_FILE="$NEW_DIR/data/dev.db"
if [ -f "$DB_FILE" ]; then
  DB_FILE="$DB_FILE" python3 - <<'PY'
import os
import sqlite3

db_file = os.environ["DB_FILE"]
conn = sqlite3.connect(db_file)
try:
    columns = {row[1] for row in conn.execute('PRAGMA table_info("User")')}
    migrations = [
        ("emailVerifiedAt", 'ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" DATETIME'),
        ("termsAgreedAt", 'ALTER TABLE "User" ADD COLUMN "termsAgreedAt" DATETIME'),
        ("privacyAgreedAt", 'ALTER TABLE "User" ADD COLUMN "privacyAgreedAt" DATETIME'),
        ("emailMarketingConsent", 'ALTER TABLE "User" ADD COLUMN "emailMarketingConsent" BOOLEAN NOT NULL DEFAULT false'),
        ("smsMarketingConsent", 'ALTER TABLE "User" ADD COLUMN "smsMarketingConsent" BOOLEAN NOT NULL DEFAULT false'),
    ]
    for column, statement in migrations:
        if column not in columns:
            conn.execute(statement)

    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "EmailVerificationCode" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "email" TEXT NOT NULL,
            "codeHash" TEXT NOT NULL,
            "expiresAt" DATETIME NOT NULL,
            "consumedAt" DATETIME,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        '''
    )
    conn.execute(
        'CREATE INDEX IF NOT EXISTS "EmailVerificationCode_email_createdAt_idx" '
        'ON "EmailVerificationCode"("email", "createdAt")'
    )
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeSetting" (
            "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
            "maxSalePricePercent" INTEGER NOT NULL DEFAULT 100,
            "maxImageSizeMb" INTEGER NOT NULL DEFAULT 5,
            "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        '''
    )
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradePost" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "sellerId" INTEGER NOT NULL,
            "linkedProductId" INTEGER,
            "title" TEXT NOT NULL,
            "category" TEXT NOT NULL,
            "creatorName" TEXT NOT NULL,
            "originalPrice" INTEGER NOT NULL,
            "originalPriceSource" TEXT,
            "salePrice" INTEGER NOT NULL,
            "condition" TEXT NOT NULL,
            "description" TEXT NOT NULL,
            "tradeMethod" TEXT NOT NULL DEFAULT 'delivery',
            "region" TEXT NOT NULL,
            "status" TEXT NOT NULL DEFAULT 'selling',
            "isHidden" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradePost_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradePost_linkedProductId_fkey" FOREIGN KEY ("linkedProductId") REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE INDEX IF NOT EXISTS "TradePost_sellerId_createdAt_idx" ON "TradePost"("sellerId", "createdAt")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradePost_category_creatorName_idx" ON "TradePost"("category", "creatorName")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradePost_status_isHidden_idx" ON "TradePost"("status", "isHidden")')
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeImage" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "postId" INTEGER NOT NULL,
            "url" TEXT NOT NULL,
            "sortOrder" INTEGER NOT NULL DEFAULT 0,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradeImage_postId_fkey" FOREIGN KEY ("postId") REFERENCES "TradePost" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeFavorite" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "userId" INTEGER NOT NULL,
            "postId" INTEGER NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradeFavorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeFavorite_postId_fkey" FOREIGN KEY ("postId") REFERENCES "TradePost" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE UNIQUE INDEX IF NOT EXISTS "TradeFavorite_userId_postId_key" ON "TradeFavorite"("userId", "postId")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeFavorite_postId_idx" ON "TradeFavorite"("postId")')
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeInquiry" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "postId" INTEGER NOT NULL,
            "buyerId" INTEGER NOT NULL,
            "sellerId" INTEGER NOT NULL,
            "message" TEXT NOT NULL,
            "isRead" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradeInquiry_postId_fkey" FOREIGN KEY ("postId") REFERENCES "TradePost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeInquiry_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeInquiry_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeInquiry_postId_createdAt_idx" ON "TradeInquiry"("postId", "createdAt")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeInquiry_sellerId_isRead_idx" ON "TradeInquiry"("sellerId", "isRead")')
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeChatThread" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "postId" INTEGER NOT NULL,
            "buyerId" INTEGER NOT NULL,
            "sellerId" INTEGER NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradeChatThread_postId_fkey" FOREIGN KEY ("postId") REFERENCES "TradePost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeChatThread_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeChatThread_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE UNIQUE INDEX IF NOT EXISTS "TradeChatThread_postId_buyerId_key" ON "TradeChatThread"("postId", "buyerId")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeChatThread_sellerId_updatedAt_idx" ON "TradeChatThread"("sellerId", "updatedAt")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeChatThread_buyerId_updatedAt_idx" ON "TradeChatThread"("buyerId", "updatedAt")')
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeChatMessage" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "threadId" INTEGER NOT NULL,
            "senderId" INTEGER NOT NULL,
            "message" TEXT NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "readAt" DATETIME,
            CONSTRAINT "TradeChatMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "TradeChatThread" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeChatMessage_threadId_createdAt_idx" ON "TradeChatMessage"("threadId", "createdAt")')
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS "TradeReport" (
            "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
            "postId" INTEGER NOT NULL,
            "reporterId" INTEGER NOT NULL,
            "reason" TEXT NOT NULL,
            "description" TEXT,
            "status" TEXT NOT NULL DEFAULT 'open',
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "TradeReport_postId_fkey" FOREIGN KEY ("postId") REFERENCES "TradePost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT "TradeReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
        '''
    )
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeReport_postId_createdAt_idx" ON "TradeReport"("postId", "createdAt")')
    conn.execute('CREATE INDEX IF NOT EXISTS "TradeReport_status_createdAt_idx" ON "TradeReport"("status", "createdAt")')
    conn.execute('INSERT OR IGNORE INTO "TradeSetting" ("id", "maxSalePricePercent", "maxImageSizeMb", "updatedAt") VALUES (1, 100, 5, CURRENT_TIMESTAMP)')
    conn.commit()
finally:
    conn.close()
PY
fi

if [ -f "$NEW_DIR/.env" ]; then
  ENV_FILE="$NEW_DIR/.env" DB_URL_VALUE="$DB_URL" python3 - <<'PY'
import os
from pathlib import Path

p = Path(os.environ["ENV_FILE"])
db_url = os.environ["DB_URL_VALUE"]
lines = p.read_text().splitlines()
out = []
seen = False

for line in lines:
    if line.lstrip().startswith("DATABASE_URL="):
        out.append(f'DATABASE_URL="{db_url}"')
        seen = True
    else:
        out.append(line)

if not seen:
    out.append(f'DATABASE_URL="{db_url}"')

p.write_text("\n".join(out) + "\n")
PY
fi

sudo systemctl stop "$SERVICE_NAME" || true

if [ -d "$RUNTIME_DIR" ]; then
  mv "$RUNTIME_DIR" "$BACKUP_DIR"
fi
mv "$NEW_DIR" "$RUNTIME_DIR"

if [ -f "$RUNTIME_DIR/node_modules/playwright/cli.js" ]; then
  if ! (cd "$RUNTIME_DIR" && node --input-type=module -e "import { chromium } from 'playwright'; const b = await chromium.launch({ headless: true }); await b.close();") >/tmp/deokjil-playwright-check.log 2>&1; then
    echo "Installing Playwright Chromium runtime..."
    (cd "$RUNTIME_DIR" && node node_modules/playwright/cli.js install chromium)

    if ! (cd "$RUNTIME_DIR" && node --input-type=module -e "import { chromium } from 'playwright'; const b = await chromium.launch({ headless: true }); await b.close();") >/tmp/deokjil-playwright-check.log 2>&1; then
      echo "Installing Playwright Linux dependencies..."
      sudo node "$RUNTIME_DIR/node_modules/playwright/cli.js" install-deps chromium
      (cd "$RUNTIME_DIR" && node node_modules/playwright/cli.js install chromium)
    fi
  fi
fi

cat > /tmp/deokjil-market.service <<SERVICE
[Unit]
Description=Deokjil Market
After=network.target

[Service]
Type=simple
User=__SERVICE_USER__
WorkingDirectory=__RUNTIME_DIR__
EnvironmentFile=__RUNTIME_DIR__/.env
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
Environment=DATABASE_URL=file:__RUNTIME_DIR__/data/dev.db
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
StandardOutput=append:__RUNTIME_DIR__/server.log
StandardError=append:__RUNTIME_DIR__/server.log

[Install]
WantedBy=multi-user.target
SERVICE

sudo cp /tmp/deokjil-market.service /etc/systemd/system/$SERVICE_NAME.service
sudo systemctl daemon-reload
sudo systemctl restart "$SERVICE_NAME"
sleep 5

sudo systemctl is-active "$SERVICE_NAME"
curl -fsS --max-time 30 http://127.0.0.1:3000 > /tmp/deokjil-home.html

if grep -q 'DATABASE_URL' /tmp/deokjil-home.html; then
  echo "DB_ERROR"
  exit 1
fi

if grep -q 'bg-white/95' /tmp/deokjil-home.html; then
  echo "HEADER_OK"
else
  echo "HEADER_MISSING"
  exit 1
fi

echo "BACKUP_DIR=$BACKUP_DIR"
'@

$remoteCommand = $remoteCommandTemplate.
  Replace("__RUNTIME_DIR__", $RuntimeDir).
  Replace("__SERVICE_NAME__", $ServiceName).
  Replace("__SERVICE_USER__", $User)

Write-Host "Installing runtime and restarting service..."
$remoteCommand | ssh @sshOptions $target "bash -s"

Write-Host "Checking public URL..."
$publicUrl = "http://${ServerIp}"
$response = Invoke-WebRequest -Uri $publicUrl -UseBasicParsing -TimeoutSec 30
if (-not $response.Content.Contains("bg-white/95")) {
  throw "Public verification failed: latest header marker not found at $publicUrl"
}
if ($response.Content.Contains("DATABASE_URL")) {
  throw "Public verification failed: database error is visible at $publicUrl"
}

Write-Host ""
Write-Host "Done."
Write-Host "Open: $publicUrl"
