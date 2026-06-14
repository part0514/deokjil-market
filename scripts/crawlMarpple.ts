import { prisma } from '@/lib/prisma';
import { crawlMarppleTargets, loadMarppleTargets } from '@/lib/marppleCrawler';

async function run() {
  const targets = await loadMarppleTargets();
  let totalSavedCount = 0;

  console.log(`마플샵 크롤러 시작: ${targets.length}개 대상`);

  const results = await crawlMarppleTargets(targets, {
    visible: process.env.CRAWL_VISIBLE === '1',
    onLog: (message) => console.log(message),
  });

  for (const result of results) {
    totalSavedCount += result.savedCount;
  }

  console.log(`전체 완료: ${totalSavedCount}개 상품 저장/갱신`);
}

run()
  .catch((error) => {
    console.error('크롤러 실행 중 오류가 발생했습니다.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
