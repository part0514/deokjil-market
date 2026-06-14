import { createHash, randomInt } from 'crypto';

const CODE_TTL_MINUTES = 10;

function getVerificationSecret() {
  return process.env.EMAIL_VERIFICATION_SECRET || process.env.USER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || 'dev-email-verification-secret';
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function createVerificationCode() {
  return String(randomInt(100000, 1000000));
}

export function hashVerificationCode(email: string, code: string) {
  return createHash('sha256')
    .update(`${normalizeEmail(email)}:${code.trim()}:${getVerificationSecret()}`)
    .digest('base64url');
}

export function createVerificationExpiry() {
  return new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);
}

export function getVerificationTtlMinutes() {
  return CODE_TTL_MINUTES;
}
