export const productCategories = [
  '아크릴',
  '포토카드',
  '키링',
  '인형',
  '스티커',
  '뱃지',
  '엽서/포스터',
  '의류',
  '문구',
  '가방/스트링백',
  '생활잡화',
  '앨범/도서',
  '기타',
] as const;

export type ProductCategory = (typeof productCategories)[number];

const categoryRules: Array<{ category: ProductCategory; keywords: string[] }> = [
  { category: '아크릴', keywords: ['아크릴', '스탠드', '스탠디', 'acrylic', 'standee'] },
  { category: '포토카드', keywords: ['포토카드', '포카', 'photocard', 'photo card'] },
  { category: '키링', keywords: ['키링', '키홀더', 'keyring', 'key holder', 'keychain'] },
  { category: '인형', keywords: ['인형', '누이', '봉제', 'plush', 'doll'] },
  { category: '스티커', keywords: ['스티커', '씰', 'sticker'] },
  { category: '뱃지', keywords: ['뱃지', '배지', 'badge', 'button'] },
  { category: '엽서/포스터', keywords: ['엽서', '포스터', 'postcard', 'poster'] },
  {
    category: '의류',
    keywords: ['티셔츠', '후드', '맨투맨', '후디', '의류', 't-shirt', 'hoodie'],
  },
  { category: '문구', keywords: ['노트', '메모', '펜', '마스킹', '문구', 'notebook', 'pen'] },
  {
    category: '가방/스트링백',
    keywords: [
      '가방',
      '백',
      '스트링백',
      '스트링 백',
      '드로스트링',
      '에코백',
      '토트백',
      '숄더백',
      'string bag',
      'drawstring',
      'drawstring bag',
      'eco bag',
      'tote bag',
      'shoulder bag',
      'bag',
    ],
  },
  { category: '생활잡화', keywords: ['컵', '머그', '파우치', '쿠션', '담요', 'mug', 'pouch'] },
  { category: '앨범/도서', keywords: ['앨범', '북', '책', '화보', 'album', 'book', 'zine'] },
];

export function inferProductCategory(name: string, fallback?: string | null): ProductCategory {
  if (fallback && productCategories.includes(fallback as ProductCategory)) {
    return fallback as ProductCategory;
  }

  const normalizedName = name.toLowerCase();
  const matchedRule = categoryRules.find((rule) =>
    rule.keywords.some((keyword) => normalizedName.includes(keyword.toLowerCase())),
  );

  return matchedRule?.category || '기타';
}
