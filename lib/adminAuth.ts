import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

export const ADMIN_SESSION_COOKIE = 'deokjil_admin_session';

const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function getSessionSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    'deokjil-market-local-dev-secret'
  );
}

export function getFallbackAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  };
}

function sign(value: string) {
  return createHmac('sha256', getSessionSecret()).update(value).digest('base64url');
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function hashAdminPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  const hash = scryptSync(password, salt, 64).toString('base64url');
  return `${salt}.${hash}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, hash] = storedHash.split('.');
  if (!salt || !hash) return false;

  const nextHash = scryptSync(password, salt, 64).toString('base64url');
  return safeEqual(nextHash, hash);
}

export async function getAdminAccount() {
  const fallback = getFallbackAdminCredentials();
  const account = await prisma.adminAccount.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  return account || { username: fallback.username, passwordHash: null };
}

export async function verifyAdminLogin(username: string, password: string) {
  const account = await prisma.adminAccount.findUnique({ where: { username } });

  if (account) {
    return verifyPassword(password, account.passwordHash);
  }

  const fallback = getFallbackAdminCredentials();
  return username === fallback.username && password === fallback.password;
}

export async function changeAdminPassword(currentPassword: string, nextPassword: string) {
  if (nextPassword.length < 6) {
    throw new Error('새 비밀번호는 6자 이상이어야 합니다.');
  }

  const fallback = getFallbackAdminCredentials();
  const existingAccount = await prisma.adminAccount.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  const username = existingAccount?.username || fallback.username;
  const currentValid = existingAccount
    ? verifyPassword(currentPassword, existingAccount.passwordHash)
    : currentPassword === fallback.password;

  if (!currentValid) {
    throw new Error('현재 비밀번호가 올바르지 않습니다.');
  }

  return prisma.adminAccount.upsert({
    where: { username },
    update: { passwordHash: hashAdminPassword(nextPassword) },
    create: { username, passwordHash: hashAdminPassword(nextPassword) },
  });
}

export function createAdminSessionValue(username: string) {
  const payload = Buffer.from(
    JSON.stringify({
      username,
      expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
    }),
  ).toString('base64url');

  return `${payload}.${sign(payload)}`;
}

export function verifyAdminSession(value?: string) {
  if (!value) return false;

  const [payload, signature] = value.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      username?: string;
      expiresAt?: number;
    };

    return Boolean(data.username && data.expiresAt && data.expiresAt > Date.now());
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  return verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}

function shouldUseSecureAdminCookie() {
  const cookieSecure = process.env.ADMIN_COOKIE_SECURE?.trim();
  if (cookieSecure === 'true') return true;
  if (cookieSecure === 'false') return false;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || '';
  return siteUrl.startsWith('https://');
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: shouldUseSecureAdminCookie(),
    path: '/',
    maxAge: SESSION_MAX_AGE,
  };
}
