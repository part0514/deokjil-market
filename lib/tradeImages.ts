import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const allowedTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

export function isAllowedTradeImage(file: File) {
  return allowedTypes.has(file.type);
}

export async function saveTradeImage(file: File, maxImageSizeMb: number) {
  if (!isAllowedTradeImage(file)) {
    throw new Error('이미지는 jpg, png, webp, gif 파일만 업로드할 수 있습니다.');
  }

  if (file.size > maxImageSizeMb * 1024 * 1024) {
    throw new Error(`이미지는 ${maxImageSizeMb}MB 이하만 업로드할 수 있습니다.`);
  }

  const extension = allowedTypes.get(file.type);
  const fileName = `${Date.now()}-${randomUUID()}.${extension}`;
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'trades');
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), Buffer.from(await file.arrayBuffer()));

  return `/uploads/trades/${fileName}`;
}
