const KOREA_TIME_OFFSET_MS = 9 * 60 * 60 * 1000;

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function toKoreaDate(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Date(date.getTime() + KOREA_TIME_OFFSET_MS);
}

export function formatKoreaDate(value: string | Date) {
  const date = toKoreaDate(value);
  return `${date.getUTCFullYear()}. ${date.getUTCMonth() + 1}. ${date.getUTCDate()}.`;
}

export function formatKoreaDateTime(value: string | Date) {
  const date = toKoreaDate(value);
  return [
    `${date.getUTCFullYear()}. ${date.getUTCMonth() + 1}. ${date.getUTCDate()}.`,
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`,
  ].join(' ');
}
