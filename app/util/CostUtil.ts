import { addDate } from './DateUtil';
import {
  BALANCE_ITEM_ID, calcTax, getCashNeed, getLinkedItem,
  getDeposit, getRoundInterest, TAX_ITEM_ID, TAX_PAYMENT_DAYS,
} from './LoanUtil';

import type { Cost, CostCategory, CostData } from '../types/cost';
import type { LoanPlan } from '../types/loan';
import type { Item } from '../types/item';

export const COST_CATEGORY: Record<CostCategory, string> = {
  option: '옵션', interior: '인테리어', appliance: '가전', furniture: '가구', moving: '이사', etc: '기타',
};

export const DEFAULT_COST_DATA: CostData = { unit: 'won', budget: 0, depositPaid: false, items: [] };

const MANWON = 10000;

/**
 * 만원 단위로 저장했던 데이터는 원 단위로 바꾼다
 */
export function toWonCostData(data:CostData): CostData {
  if (data.unit === 'won') return data;

  return {
    ...data,
    unit: 'won',
    budget: data.budget * MANWON,
    items: data.items.map((cost) => ({ ...cost, amount: cost.amount * MANWON })),
  };
}

//원 -> '180,343,500원': 목록처럼 금액을 비교하는 곳
export function formatExactWon(won:number): string {
  return `${Math.round(won).toLocaleString('ko-KR')}원`;
}

//원 -> '1억 8,034만원': 요약처럼 크게 보여주는 곳. 만원 아래는 버린다
export function formatShortWon(won:number): string {
  return formatWon(won < MANWON ? won : Math.floor(won / MANWON) * MANWON);
}

//원 -> '1억 2,384만원', '450만 5,000원'
export function formatWon(won:number): string {
  const value = Math.round(won);
  const parts = [
    [Math.floor(value / 100000000), '억'],
    [Math.floor(value % 100000000 / MANWON), '만'],
    [value % MANWON, ''],
  ].filter(([count]) => count).map(([count, unit]) => `${count.toLocaleString('ko-KR')}${unit}`);

  return `${parts.join(' ') || '0'}원`;
}

//목록 한 줄. 직접 입력한 비용과 대출에서 가져온 비용을 함께 다룬다
export interface CostRow {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
  paid: boolean;
  linked: boolean; //대출에서 가져온 항목
  checkable: boolean;
}

const getScheduleId = (costId:string) => `cost-${costId}`;

export function getCostItem(items:Item[], costId:string): Item | undefined {
  return getLinkedItem(items, getScheduleId(costId));
}

/**
 * 대출 정보로 계산하는 비용: 계약금, 잔금일 자기자금, 세금·대출 비용
 * 중도금은 대출로 내므로 따로 더하지 않는다
 */
function getLoanRows(plan:LoanPlan, data:CostData, items:Item[], moveInDate:string): CostRow[] {
  const { need } = getCashNeed(plan, moveInDate);
  const deposit = getDeposit(plan) ?? 0;
  const tax = calcTax(plan).total;
  const rows: CostRow[] = [];
  const base = { linked: true, checkable: false };

  if (deposit > 0) {
    rows.push({ ...base, id: 'deposit', name: '분양 계약금', category: '분양', amount: deposit * MANWON, date: '', paid: data.depositPaid, checkable: true });
  }
  //잔금과 세금은 일정에 추가한 뒤 완료하면 납부 완료가 된다
  if (need !== null && need > 0) {
    rows.push({ ...base, id: 'balance', name: '잔금일 자기자금', category: '분양', amount: Math.round(need) * MANWON, date: moveInDate, paid: getLinkedItem(items, BALANCE_ITEM_ID)?.completed ?? false });
  }
  if (tax > 0) {
    const date = moveInDate ? addDate(moveInDate, TAX_PAYMENT_DAYS, 'day') ?? '' : '';
    rows.push({ ...base, id: 'tax', name: '세금·대출 비용', category: '세금', amount: Math.round(tax * MANWON), date, paid: getLinkedItem(items, TAX_ITEM_ID)?.completed ?? false });
  }
  return rows;
}

/**
 * 비용 목록: 납부 예정이 먼저, 그 안에서는 날짜순 (날짜가 없으면 뒤)
 */
export function getCostRows(data:CostData, plan:LoanPlan | null, items:Item[], moveInDate:string): CostRow[] {
  const own = data.items.map((cost) => ({
    id: cost.id,
    name: cost.name,
    category: COST_CATEGORY[cost.category],
    amount: cost.amount,
    date: cost.date,
    paid: getCostItem(items, cost.id)?.completed ?? cost.paid,
    linked: false,
    checkable: true,
  }));
  const rows = [...(plan ? getLoanRows(plan, data, items, moveInDate) : []), ...own];

  return rows.sort((a, b) => Number(a.paid) - Number(b.paid) || (a.date || '9999').localeCompare(b.date || '9999'));
}

/**
 * 비용을 일정에 반영: scheduled이고 날짜가 있으면 추가하거나 고치고, 아니면 삭제
 */
export function syncCostItem(items:Item[], cost:Cost, scheduled:boolean): Item[] {
  const old = getCostItem(items, cost.id);

  if (!scheduled || !cost.date) return items.filter((item) => item !== old);

  const next: Item = {
    id: getScheduleId(cost.id),
    type: 'task',
    title: cost.name,
    category: cost.category === 'option' ? 'option' : cost.category === 'moving' ? 'movein' : 'etc',
    dueDate: cost.date,
    memo: `납부 금액 ${formatWon(cost.amount)}`,
    important: old?.important ?? false,
    completed: cost.paid,
  };
  return old ? items.map((item) => item === old ? next : item) : [...items, next];
}

export interface Purchase {
  total: number; //총 구매 비용(원)
  loan: number; //그중 잔금대출
  mine: number; //그중 내 돈
  paid: number; //지금까지 낸 내 돈
  parts: {label:string; amount:number}[]; //합치면 total
  isInterestMissing: boolean; //입주일이 없어 중도금 이자를 더하지 못함
}

/**
 * 아파트를 사는 데 드는 전체 비용: 분양가 + 중도금 이자 + 세금·대출 비용 + 직접 입력한 비용
 * 입주 후에 내는 잔금대출 이자는 넣지 않는다
 */
export function getPurchase(plan:LoanPlan | null, data:CostData, rows:CostRow[], moveInDate:string): Purchase {
  const sum = (list:{amount:number}[]) => list.reduce((total, item) => total + item.amount, 0);
  const isInterestMissing = !!plan && plan.interestType !== 'free' && !moveInDate;
  const parts: Purchase['parts'] = [];
  let loan = 0;

  if (plan) {
    const interest = plan.interestType === 'free' || !moveInDate ? 0
      : plan.rounds.reduce((total, round) => total + getRoundInterest(plan, round, moveInDate), 0);

    parts.push({ label: '분양가', amount: Number(plan.setup.price) * MANWON });
    parts.push({ label: '중도금 이자', amount: Math.round(interest) * MANWON });
    parts.push({ label: '세금·대출 비용', amount: Math.round(calcTax(plan).total * MANWON) });
    loan = getCashNeed(plan, moveInDate).loan * MANWON;
  }

  //직접 입력한 비용은 분류별로 모은다
  const own = rows.filter((row) => !row.linked);
  for (const category of Object.values(COST_CATEGORY)) {
    parts.push({ label: category, amount: sum(own.filter((row) => row.category === category)) });
  }

  const total = sum(parts);

  return {
    total,
    loan,
    mine: Math.max(0, total - loan),
    paid: sum(rows.filter((row) => row.paid)),
    parts: parts.filter((part) => part.amount > 0),
    isInterestMissing,
  };
}
