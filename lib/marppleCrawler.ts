import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { prisma } from '@/lib/prisma';
import { inferProductCategory } from '@/lib/productCategories';

export type SupportedPlatform = 'auto' | 'marpple' | 'fanding' | 'witchform' | 'smartstore' | 'generic';

export type CrawlTarget = {
  name: string;
  url: string;
  platform?: SupportedPlatform | string;
};

type CrawledProduct = {
  url: string;
  image: string;
  name: string;
  price: number;
  description: string;
};

export type CrawlResult = {
  targetName: string;
  platform: string;
  foundCount: number;
  savedCount: number;
  newCount: number;
  existingCount: number;
  priceChangedCount: number;
  unavailableCount: number;
};

type CrawlOptions = {
  visible?: boolean;
  signal?: AbortSignal;
  onLog?: (message: string) => void;
  onProgress?: (progress: { current: number; total: number; label: string }) => void;
};

const platformLabels: Record<Exclude<SupportedPlatform, 'auto'>, string> = {
  marpple: '마플샵',
  fanding: '팬딩',
  witchform: '윗치폼',
  smartstore: '스마트스토어',
  generic: '기타',
};

const defaultTargets: CrawlTarget[] = [
  {
    name: '브이스테이지',
    url: 'https://marpple.shop/kr/VFESTA/products?cate_root_id=1',
    platform: 'marpple',
  },
];

function assertNotAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('CRAWL_ABORTED');
}

async function wait(page: Page, ms: number, signal?: AbortSignal) {
  assertNotAborted(signal);

  await Promise.race([
    page.waitForTimeout(ms),
    new Promise((_, reject) => {
      signal?.addEventListener('abort', () => reject(new Error('CRAWL_ABORTED')), {
        once: true,
      });
    }),
  ]);

  assertNotAborted(signal);
}

export function detectPlatform(url: string): SupportedPlatform {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('marpple')) return 'marpple';
    if (host.includes('fanding')) return 'fanding';
    if (host.includes('witchform')) return 'witchform';
    if (host.includes('smartstore.naver.com') || host.includes('brand.naver.com')) return 'smartstore';
    return 'generic';
  } catch {
    return 'generic';
  }
}

function normalizePlatform(platform: string | undefined, url: string): Exclude<SupportedPlatform, 'auto'> {
  const detectedPlatform = detectPlatform(url);

  if (detectedPlatform !== 'generic' && detectedPlatform !== 'auto') {
    return detectedPlatform;
  }

  if (!platform || platform === 'auto') return 'generic';

  const loweredPlatform = platform.toLowerCase();
  if (platform === '마플샵' || loweredPlatform.includes('marpple')) return 'marpple';
  if (platform === '팬딩' || loweredPlatform.includes('fanding')) return 'fanding';
  if (platform === '윗치폼' || loweredPlatform.includes('witchform')) return 'witchform';
  if (platform === '스마트스토어' || loweredPlatform.includes('smartstore') || loweredPlatform.includes('naver')) {
    return 'smartstore';
  }
  if (platform === '기타' || loweredPlatform === 'generic') return 'generic';
  return 'generic';
}

export function getPlatformLabel(platform: string | undefined, url: string) {
  return platformLabels[normalizePlatform(platform, url)];
}

export function inferCreatorName(url: string) {
  try {
    const parsedUrl = new URL(url);
    const segments = parsedUrl.pathname.split('/').filter(Boolean);
    if (detectPlatform(url) === 'smartstore') {
      return segments[0] || parsedUrl.hostname.replace(/^www\./, '');
    }
    const krIndex = segments.indexOf('kr');
    return segments[krIndex + 1] || segments[0] || parsedUrl.hostname.replace(/^www\./, '');
  } catch {
    return '크리에이터';
  }
}

export async function loadMarppleTargets() {
  const targetPath = path.join(process.cwd(), 'scripts', 'marppleTargets.json');

  try {
    const file = await fs.readFile(targetPath, 'utf8');
    const targets = JSON.parse(file) as CrawlTarget[];
    return targets.filter((target) => target.name && target.url);
  } catch {
    return defaultTargets;
  }
}

async function scrollToBottom(page: Page, signal?: AbortSignal) {
  let sameBottomCount = 0;

  while (sameBottomCount < 3) {
    assertNotAborted(signal);
    await page.evaluate(() => window.scrollBy(0, 700));
    await wait(page, 800, signal);

    const isBottom = await page.evaluate(
      () => Math.ceil(window.scrollY + window.innerHeight) >= document.body.scrollHeight - 50,
    );
    sameBottomCount = isBottom ? sameBottomCount + 1 : 0;
  }
}

function dedupeProducts(products: CrawledProduct[]) {
  return [...new Map(products.map((product) => [product.url, product])).values()];
}

async function collectMarppleProducts(page: Page, target: CrawlTarget, signal?: AbortSignal) {
  const productMap = new Map<string, CrawledProduct>();
  let hasNextPage = true;

  assertNotAborted(signal);
  await page.goto(target.url, { waitUntil: 'networkidle', timeout: 60_000 });
  await wait(page, 3_000, signal);

  while (hasNextPage) {
    await scrollToBottom(page, signal);

    const products = await page.evaluate(() => {
      const cards = Array.from(
        document.querySelectorAll(
          'div[data-rune="CardProductControllerView"], div[data-rune="CardProductView"]',
        ),
      );

      return cards
        .map((card) => {
          const link = card.querySelector('a[href*="/products/"]') as HTMLAnchorElement | null;
          const image = card.querySelector('img') as HTMLImageElement | null;
          const price = card.querySelector('span[data-rune="PriceView"], .price');

          if (!link || !image?.src || image.src.startsWith('data:image')) return null;

          return {
            url: link.href,
            image: image.src,
            name: image.alt || '상품명 없음',
            price: Number.parseInt(price?.textContent?.replace(/[^0-9]/g, '') || '0', 10),
            description: '',
          };
        })
        .filter(Boolean);
    });

    for (const product of products as CrawledProduct[]) {
      productMap.set(product.url, product);
    }

    const nextButton = await page.$('span[class*="pages"] button[class*="active"] + button');
    if (!nextButton) {
      hasNextPage = false;
      continue;
    }

    await nextButton.click();
    await wait(page, 4_000, signal);
    await page.evaluate(() => window.scrollTo(0, 0));
  }

  return [...productMap.values()];
}

async function collectFandingProducts(page: Page, target: CrawlTarget, signal?: AbortSignal) {
  assertNotAborted(signal);
  await page.goto(target.url, { waitUntil: 'networkidle', timeout: 60_000 });
  await wait(page, 3_000, signal);
  await scrollToBottom(page, signal);

  const products = (await page.evaluate(() => {
    const getPrice = (text: string) => {
      const match = text.match(/([0-9][0-9,]*)\s*원/);
      return Number.parseInt((match?.[1] || '0').replace(/,/g, ''), 10);
    };
    const cleanName = (text: string) =>
      text
        .replace(/\d+%\s*/g, '')
        .replace(/[0-9][0-9,]*\s*원[\s\S]*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    return Array.from(document.querySelectorAll('a[href*="/shop/"]'))
      .map((anchor) => {
        const link = anchor as HTMLAnchorElement;
        const image = link.querySelector('img') as HTMLImageElement | null;
        const text = (link.textContent || '').replace(/\s+/g, ' ').trim();
        const price = getPrice(text);
        const name = cleanName(text) || image?.alt || '상품명 없음';

        if (!image?.src || image.src.startsWith('data:image') || !price) return null;

        return {
          url: link.href,
          image: image.src,
          name,
          price,
          description: '',
        };
      })
      .filter(Boolean);
  })) as CrawledProduct[];

  return dedupeProducts(products);
}

async function collectSmartStoreProducts(page: Page, target: CrawlTarget, signal?: AbortSignal) {
  const fallbackProducts = await collectSmartStoreProductsFromNaverSearchApi(target);
  if (fallbackProducts.length > 0) return fallbackProducts;

  if (hasNaverShoppingApiKeys()) {
    throw new Error(
      '네이버 쇼핑 검색 API 키는 정상으로 확인됐지만, 해당 검색어로 대상 스마트스토어 상품을 찾지 못했습니다. 수집 대상의 표시 이름을 실제 상품명/브랜드명에 가까운 검색어로 수정하거나 상품을 수동 등록해 주세요.',
    );
  }

  assertNotAborted(signal);
  await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await wait(page, 4_000, signal);
  await scrollToBottom(page, signal);

  const products = (await page.evaluate(() => {
    const normalizeText = (value: string) => value.replace(/\s+/g, ' ').trim();
    const getPrice = (text: string) => {
      const priceText = text.match(/([0-9][0-9,]*)\s*원/)?.[1] || text.match(/([0-9][0-9,]*)/)?.[1] || '0';
      return Number.parseInt(priceText.replace(/,/g, ''), 10);
    };
    const cleanName = (text: string) =>
      normalizeText(text)
        .replace(/[0-9][0-9,]*\s*원[\s\S]*$/g, '')
        .replace(/무료배송|찜하기|장바구니|구매하기/g, '')
        .trim();

    return Array.from(document.querySelectorAll('a[href*="/products/"]'))
      .map((anchor) => {
        const link = anchor as HTMLAnchorElement;
        const href = new URL(link.getAttribute('href') || link.href, window.location.href).href;
        const container =
          link.closest('li, article, div[class*="product"], div[class*="Product"], div[class*="item"], div[class*="Item"]') ||
          link;
        const image = (container.querySelector('img') || link.querySelector('img')) as HTMLImageElement | null;
        const text = normalizeText(container.textContent || link.textContent || '');
        const price = getPrice(text);
        const name =
          image?.alt?.trim() ||
          link.getAttribute('title')?.trim() ||
          link.getAttribute('aria-label')?.trim() ||
          cleanName(text) ||
          '상품명 없음';

        if (!href.includes('/products/') || !image?.src || image.src.startsWith('data:image') || !price) return null;

        return {
          url: href.split('?')[0],
          image: image.src,
          name,
          price,
          description: '',
        };
      })
      .filter(Boolean);
  })) as CrawledProduct[];

  const dedupedProducts = dedupeProducts(products);
  if (dedupedProducts.length > 0) return dedupedProducts;

  const pageText = await page.locator('body').innerText({ timeout: 5_000 }).catch(() => '');
  const blockedSignals = [
    '현재 서비스 접속이 불가합니다',
    '쇼핑 서비스 접속이 일시적으로 제한되었습니다',
    '네이버 : 로그인',
    '아이디 또는 전화번호',
  ];

  if (blockedSignals.some((signalText) => pageText.includes(signalText))) {
    throw new Error(
      '스마트스토어가 서버 자동 수집 요청을 차단했습니다. 네이버 쇼핑 검색 API 키(NAVER_SHOPPING_CLIENT_ID, NAVER_SHOPPING_CLIENT_SECRET)를 설정하거나 상품을 수동 등록해 주세요.',
    );
  }

  return dedupedProducts;
}

function getSmartStoreName(url: string) {
  try {
    return new URL(url).pathname.split('/').filter(Boolean)[0] || '';
  } catch {
    return '';
  }
}

function normalizeImageUrl(url: string | undefined) {
  if (!url) return '';
  if (url.startsWith('//')) return `https:${url}`;
  return url;
}

function hasNaverShoppingApiKeys() {
  return Boolean(
    process.env['NAVER_SHOPPING_CLIENT_ID'] && process.env['NAVER_SHOPPING_CLIENT_SECRET'],
  );
}

async function collectSmartStoreProductsFromNaverSearchApi(target: CrawlTarget) {
  const clientId = process.env['NAVER_SHOPPING_CLIENT_ID'];
  const clientSecret = process.env['NAVER_SHOPPING_CLIENT_SECRET'];

  if (!clientId || !clientSecret) return [];

  const storeName = getSmartStoreName(target.url);
  const query = encodeURIComponent(target.name || storeName || '굿즈');
  const apiUrl = `https://openapi.naver.com/v1/search/shop.json?query=${query}&display=100&sort=date`;
  const response = await fetch(apiUrl, {
    headers: {
      'X-Naver-Client-Id': clientId,
      'X-Naver-Client-Secret': clientSecret,
    },
    cache: 'no-store',
  });

  if (!response.ok) return [];

  const payload = (await response.json()) as {
    items?: Array<{
      title?: string;
      link?: string;
      image?: string;
      lprice?: string;
      mallName?: string;
    }>;
  };
  const stripTags = (value: string) => value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

  return dedupeProducts(
    (payload.items || [])
      .filter((item) => {
        const link = item.link || '';
        const mallName = item.mallName || '';
        return (
          !storeName ||
          link.toLowerCase().includes(`smartstore.naver.com/${storeName.toLowerCase()}`) ||
          mallName.toLowerCase().includes(storeName.toLowerCase()) ||
          mallName.includes(target.name)
        );
      })
      .map((item) => ({
        url: item.link || '',
        image: normalizeImageUrl(item.image),
        name: stripTags(item.title || '상품명 없음'),
        price: Number.parseInt(item.lprice || '0', 10),
        description: '',
      }))
      .filter((product) => product.url && product.image && product.price),
  );
}

async function collectGenericProducts(page: Page, target: CrawlTarget, signal?: AbortSignal) {
  assertNotAborted(signal);
  await page.goto(target.url, { waitUntil: 'networkidle', timeout: 60_000 });
  await wait(page, 3_000, signal);
  await scrollToBottom(page, signal);

  const products = (await page.evaluate(() => {
    const blockedWords = ['login', 'signin', 'signup', 'cart', 'basket', 'search', 'notice', 'policy'];
    const productWords = ['product', 'products', 'goods', 'shop', 'store', 'form', 'order', 'market', 'item'];
    const normalizeText = (value: string) => value.replace(/\s+/g, ' ').trim();
    const getPrice = (text: string) => {
      if (!/(원|KRW)/i.test(text)) return 0;
      const match = text.match(/([0-9][0-9,]*)/);
      return Number.parseInt((match?.[1] || '0').replace(/,/g, ''), 10);
    };

    return Array.from(document.querySelectorAll('a[href]'))
      .map((anchor) => {
        const link = anchor as HTMLAnchorElement;
        const href = link.href;
        const lowerHref = href.toLowerCase();
        if (!href || blockedWords.some((word) => lowerHref.includes(word))) return null;

        const container =
          link.closest(
            'article, li, section, div[class*="card"], div[class*="item"], div[class*="product"], div[class*="goods"]',
          ) || link;
        const image = container.querySelector('img') as HTMLImageElement | null;
        const text = normalizeText(container.textContent || link.textContent || '');
        const price = getPrice(text);
        const name =
          image?.alt?.trim() ||
          (link.getAttribute('aria-label') || '').trim() ||
          (text.split(/[|·]/)[0] || '').trim() ||
          '상품명 없음';
        const looksLikeProduct = productWords.some((word) => lowerHref.includes(word)) || price > 0;

        if (!looksLikeProduct || !image?.src || image.src.startsWith('data:image')) return null;

        return {
          url: href,
          image: image.src,
          name,
          price,
          description: '',
        };
      })
      .filter(Boolean);
  })) as CrawledProduct[];

  return dedupeProducts(products);
}

async function collectProductList(page: Page, target: CrawlTarget, signal?: AbortSignal) {
  const platform = normalizePlatform(target.platform, target.url);
  if (platform === 'marpple') return collectMarppleProducts(page, target, signal);
  if (platform === 'fanding') return collectFandingProducts(page, target, signal);
  if (platform === 'smartstore') return collectSmartStoreProducts(page, target, signal);
  return collectGenericProducts(page, target, signal);
}

async function collectDescription(page: Page, product: CrawledProduct, signal?: AbortSignal) {
  try {
    assertNotAborted(signal);
    await page.goto(product.url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await wait(page, 2_000, signal);
    await scrollToBottom(page, signal);
    await wait(page, 1_000, signal);

    const description = await page.evaluate(() => {
      const escapeHtml = (value: string) =>
        value
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')
          .replaceAll('"', '&quot;')
          .replaceAll("'", '&#039;');
      const normalizeText = (value: string) => value.replace(/\s+/g, ' ').trim();
      const detailSection =
        document.querySelector('#image-section') ||
        document.querySelector('[data-rune*="ProductDetail"]') ||
        document.querySelector('.product-story-images') ||
        document.querySelector('.product-detail') ||
        document.querySelector('.goods-detail') ||
        document.querySelector('[class*="description"]') ||
        document.querySelector('[class*="detail"]') ||
        document.querySelector('main');

      if (!detailSection) return '';

      const title =
        normalizeText(document.querySelector('h1')?.textContent || '') ||
        normalizeText(document.querySelector('[class*="title"]')?.textContent || '');
      const metaDescription =
        document
          .querySelector('meta[name="description"], meta[property="og:description"]')
          ?.getAttribute('content') || '';
      const textCandidates = Array.from(
        detailSection.querySelectorAll('p, li, h2, h3, [class*="desc"], [class*="info"]'),
      )
        .map((node) => normalizeText(node.textContent || ''))
        .filter((text) => text.length > 12)
        .filter((text, index, list) => list.indexOf(text) === index)
        .slice(0, 16);
      const images = Array.from(detailSection.querySelectorAll('img'))
        .map((image) => image.getAttribute('data-src') || image.getAttribute('src') || image.src)
        .filter((src): src is string => Boolean(src) && !src.startsWith('data:image'))
        .filter((src, index, list) => list.indexOf(src) === index)
        .slice(0, 24);
      const textHtml = [title, metaDescription, ...textCandidates]
        .filter(Boolean)
        .filter((text, index, list) => list.indexOf(text) === index)
        .map((text) => `<p>${escapeHtml(text)}</p>`)
        .join('');
      const imageHtml = images
        .map(
          (src) =>
            `<img src="${escapeHtml(src)}" alt="상품 상세 이미지" style="max-width: 100%; height: auto; display: block; margin: 0 auto;" />`,
        )
        .join('');

      return [textHtml, imageHtml].filter(Boolean).join('');
    });

    return description.length > 20 ? description : '';
  } catch (error) {
    if (error instanceof Error && error.message === 'CRAWL_ABORTED') throw error;
    return '';
  }
}

async function saveProducts(target: CrawlTarget, products: CrawledProduct[], platformLabel: string) {
  const existingCreator = await prisma.creator.findFirst({
    where: { name: target.name },
  });
  const creator = existingCreator
    ? await prisma.creator.update({
        where: { id: existingCreator.id },
        data: { platform: platformLabel, url: target.url },
      })
    : await prisma.creator.create({
        data: { name: target.name, platform: platformLabel, url: target.url },
      });

  let savedCount = 0;
  let newCount = 0;
  let existingCount = 0;
  let priceChangedCount = 0;
  const productUrls = products.map((product) => product.url);
  const unavailableResult = await prisma.product.updateMany({
    where: {
      creatorId: creator.id,
      productUrl: { notIn: productUrls.length > 0 ? productUrls : [''] },
    },
    data: { unavailableSince: new Date() },
  });

  for (const product of products) {
    const existingProduct = await prisma.product.findUnique({
      where: { productUrl: product.url },
      select: { price: true, category: true },
    });
    const priceChanged = Boolean(existingProduct) && existingProduct?.price !== product.price;
    const category = inferProductCategory(product.name, existingProduct?.category || null);

    if (existingProduct) existingCount++;
    else newCount++;
    if (priceChanged) priceChangedCount++;

    await prisma.product.upsert({
      where: { productUrl: product.url },
      update: {
        creatorId: creator.id,
        name: product.name,
        category,
        price: product.price,
        previousPrice: priceChanged ? existingProduct?.price : undefined,
        priceChangedAt: priceChanged ? new Date() : undefined,
        image: product.image,
        platform: platformLabel,
        description: product.description || undefined,
        lastSeenAt: new Date(),
        unavailableSince: null,
      },
      create: {
        creatorId: creator.id,
        name: product.name,
        category,
        price: product.price,
        image: product.image,
        productUrl: product.url,
        platform: platformLabel,
        description: product.description,
        lastSeenAt: new Date(),
        unavailableSince: null,
      },
    });

    savedCount++;
  }

  return {
    savedCount,
    newCount,
    existingCount,
    priceChangedCount,
    unavailableCount: unavailableResult.count,
  };
}

export async function crawlMarppleTargets(targets: CrawlTarget[], options: CrawlOptions = {}) {
  let browser: Browser | null = null;
  const canShowBrowser = options.visible && process.env.NODE_ENV !== 'production';

  const closeBrowser = () => {
    void browser?.close().catch(() => undefined);
  };

  options.signal?.addEventListener('abort', closeBrowser, { once: true });

  try {
    if (options.visible && !canShowBrowser) {
      options.onLog?.('운영 서버에서는 브라우저 화면 표시를 사용할 수 없어 headless 모드로 수집합니다.');
    }

    browser = await chromium.launch({ headless: !canShowBrowser });
    const page = await browser.newPage();
    const results: CrawlResult[] = [];

    for (const target of targets) {
      assertNotAborted(options.signal);

      const normalizedPlatform = normalizePlatform(target.platform, target.url);
      const label = getPlatformLabel(normalizedPlatform, target.url);

      options.onLog?.(`[${target.name}] ${label} 목록 수집 시작`);
      options.onProgress?.({ current: 0, total: 1, label: '목록 수집 중' });

      const products = await collectProductList(page, target, options.signal);
      options.onLog?.(`[${target.name}] ${products.length}개 상품 발견`);

      for (const [index, product] of products.entries()) {
        assertNotAborted(options.signal);
        options.onProgress?.({
          current: index + 1,
          total: products.length,
          label: product.name,
        });
        options.onLog?.(`상세 수집 ${index + 1}/${products.length}: ${product.name}`);
        product.description = await collectDescription(page, product, options.signal);
      }

      const saveResult = await saveProducts(target, products, label);

      results.push({
        targetName: target.name,
        platform: label,
        foundCount: products.length,
        ...saveResult,
      });

      options.onLog?.(
        `[${target.name}] 저장 ${saveResult.savedCount}개, 신규 ${saveResult.newCount}개, 가격 변경 ${saveResult.priceChangedCount}개, 품절 가능 ${saveResult.unavailableCount}개`,
      );
    }

    return results;
  } finally {
    options.signal?.removeEventListener('abort', closeBrowser);
    await browser?.close().catch(() => undefined);
  }
}
