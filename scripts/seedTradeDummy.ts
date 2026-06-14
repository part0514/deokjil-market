import { PrismaClient } from '@prisma/client';
import { hashUserPassword } from '../lib/userAuth';

const prisma = new PrismaClient();

async function main() {
  const seller = await prisma.user.upsert({
    where: { email: 'trade-seller@example.com' },
    update: {},
    create: {
      email: 'trade-seller@example.com',
      username: '중고판매자',
      passwordHash: hashUserPassword('password123'),
      emailVerifiedAt: new Date(),
      termsAgreedAt: new Date(),
      privacyAgreedAt: new Date(),
    },
  });

  await prisma.tradeSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, maxSalePricePercent: 100 },
  });

  const samples = [
    {
      title: '아크릴 스탠드 미개봉',
      category: '아크릴',
      creatorName: '허니즈',
      originalPrice: 12000,
      salePrice: 12000,
      condition: '미개봉',
      region: '전국 택배',
      description: '공식 판매가 그대로 판매합니다. 포장 미개봉 상태입니다.',
    },
    {
      title: '포토카드 세트',
      category: '포토카드',
      creatorName: '스텔라이브',
      originalPrice: 8000,
      salePrice: 7000,
      condition: '거의 새것',
      region: '서울',
      description: '슬리브 보관했고 눈에 띄는 하자는 없습니다.',
    },
  ];

  for (const sample of samples) {
    await prisma.tradePost.create({
      data: {
        sellerId: seller.id,
        ...sample,
        originalPriceSource: '더미 데이터: 공식 판매가 기준',
        tradeMethod: '택배',
        status: '판매중',
      },
    });
  }

  console.log('Seeded trade dummy data.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
