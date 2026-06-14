import { prisma } from '@/lib/prisma';

export const tradeConditions = ['미개봉', '거의 새것', '사용감 있음', '하자 있음'] as const;
export const tradeStatuses = ['판매중', '예약중', '판매완료'] as const;
export const tradeMethods = ['택배'] as const;
export const tradeReportReasons = ['웃돈 거래', '사기 의심', '부적절한 상품', '잘못된 카테고리', '기타'] as const;

export function sanitizeText(value: string, maxLength: number) {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function parsePositiveInt(value: unknown) {
  const number = Number.parseInt(String(value || ''), 10);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function getAllowedSalePrice(originalPrice: number, maxSalePricePercent: number) {
  return Math.floor((originalPrice * maxSalePricePercent) / 100);
}

export function getSalePriceRatio(originalPrice: number, salePrice: number) {
  if (!originalPrice) return 0;
  return Math.round((salePrice / originalPrice) * 100);
}

export async function getTradeSetting() {
  return prisma.tradeSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, maxSalePricePercent: 100 },
  });
}

export function isValidChoice<T extends readonly string[]>(choices: T, value: string): value is T[number] {
  return choices.includes(value as T[number]);
}
