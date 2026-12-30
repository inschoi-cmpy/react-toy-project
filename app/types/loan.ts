export type InterestType = 'later' | 'self' | 'free'; //후불제, 매달 납부, 무이자

export interface LoanRound {
  amount: number; //만원
  date: string; //실행일 'YYYY-MM-DD'
  rate: string; //회차별 금리(연 %). 비어 있으면 기본 금리
}

//처음 설정에서 입력하는 값
export interface LoanSetup {
  price: string; //분양가(만원)
  ratio: string; //중도금 비율(%)
  count: string; //회차 수
  first: string; //1회차 실행일
  gap: string; //회차 간격(개월)
}

export type BalanceMethod = 'equal' | 'principal' | 'bullet'; //원리금균등, 원금균등, 만기일시

//잔금대출에서 입력하는 값
export interface BalancePlan {
  depositAmount?: string; //계약금(만원). 입력하기 전에는 없다
  deposit?: string; //예전에 저장한 계약금 비율(%). depositAmount가 없을 때만 쓴다
  amount: string; //대출 금액(만원)
  rate: string; //금리(연 %)
  years: string; //대출 기간(년)
  method: BalanceMethod;
}

//세금·비용에서 입력하는 값
export interface TaxPlan {
  isLarge: boolean; //전용면적 85㎡ 초과
  isFirst: boolean; //생애최초 감면 적용
  extraWon?: string; //등기·법무사 비용(원)
  extra?: string; //예전에 만원 단위로 저장한 값. extraWon이 없을 때만 쓴다
}

export interface LoanPlan {
  setup: LoanSetup;
  rate: string; //기본 금리(연 %)
  interestType: InterestType;
  rounds: LoanRound[];
  balance?: BalancePlan;
  tax?: TaxPlan;
}
