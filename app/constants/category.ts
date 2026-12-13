//카테고리 정의
export const CATEGORY = {
  contract: '계약',
  option: '옵션',
  loan: '대출',
  movein: '입주',
  etc: '기타',
};

//return 'contract' | 'option' | 'loan' | 'movein' | 'etc'
export type CategoryKey = keyof typeof CATEGORY;