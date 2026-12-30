export type CostCategory = 'option' | 'interior' | 'appliance' | 'furniture' | 'moving' | 'etc';

export interface Cost {
  id: string;
  name: string;
  amount: number; //원
  category: CostCategory;
  date: string; //납부 날짜 'YYYY-MM-DD'. 없으면 ''
  paid: boolean; //일정에 추가한 비용은 일정의 완료 여부를 따른다
}

export interface CostData {
  unit?: 'won'; //없으면 예전에 만원 단위로 저장한 데이터
  budget: number; //입주 총예산(원). 0이면 설정 전
  depositPaid: boolean; //분양 계약금을 냈는지
  items: Cost[];
}
