import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

export const USER_SESSION_COOKIE = 'deokjil_user_session';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

function getSessionSecret() {
  return (
    process.env.USER_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    'deokjil-market-user-local-dev-secret'
  );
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

export function hashUserPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  const hash = scryptSync(password, salt, 64).toString('base64url');
  return `${salt}.${hash}`;
}

export function verifyUserPassword(password: string, storedHash: string) {
  const [salt, hash] = storedHash.split('.');
  if (!salt || !hash) return false;

  const nextHash = scryptSync(password, salt, 64).toString('base64url');
  return safeEqual(nextHash, hash);
}

export function createUserSessionValue(user: { id: number; username: string }) {
  const payload = Buffer.from(
    JSON.stringify({
      userId: user.id,
      username: user.username,
      expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
    }),
  ).toString('base64url');

  return `${payload}.${sign(payload)}`;
}

export function verifyUserSession(value?: string) {
  if (!value) return null;

  const [payload, signature] = value.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId?: number;
      username?: string;
      expiresAt?: number;
    };

    if (!data.userId || !data.username || !data.expiresAt || data.expiresAt <= Date.now()) {
      return null;
    }

    return { id: data.userId, username: data.username };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = verifyUserSession(cookieStore.get(USER_SESSION_COOKIE)?.value);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, username: true },
  });

  return user;
}

export function getUserCookieOptions() {
  const cookieSecure = process.env.USER_COOKIE_SECURE?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || '';

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: cookieSecure === 'true' || (cookieSecure !== 'false' && siteUrl.startsWith('https://')),
    path: '/',
    maxAge: SESSION_MAX_AGE,
  };
}
