import { addDate, getDateDiff, isValidDate } from './DateUtil';

import type { BalanceMethod, BalancePlan, LoanPlan, LoanRound, LoanSetup, TaxPlan } from '../types/loan';
import type { Item } from '../types/item';

export const MAX_ROUNDS = 12;
export const MAX_RATE = 30;

const SCHEDULE_ID_PREFIX = 'loan-round-'; //일정과 회차를 연결하는 id
export const BALANCE_ITEM_ID = 'loan-balance'; //잔금 납부 일정
export const TAX_ITEM_ID = 'loan-acquisition-tax'; //취득세 납부기한 일정
export const TAX_PAYMENT_DAYS = 60; //취득일부터 취득세 납부기한까지

export const DEFAULT_BALANCE: BalancePlan = { amount: '', rate: '4.5', years: '30', method: 'equal' };
export const DEFAULT_TAX: TaxPlan = { isLarge: false, isFirst: false };

export function isValidRate(rate:string): boolean {
  const value = Number(rate);
  return rate.trim() !== '' && value >= 0 && value <= MAX_RATE;
}

const DEFAULT_DEPOSIT_RATIO = 10; //계약금을 입력하기 전에 채워 두는 비율(%)

/**
 * 계약금 입력칸의 값(만원). 입력한 적이 없으면 비율(예전에 저장한 값, 없으면 10%)로 계산
 */
export function getDepositText(plan:LoanPlan): string {
  const balance = plan.balance;
  if (balance?.depositAmount !== undefined) return balance.depositAmount;

  const ratio = (balance?.deposit ?? '').trim() === '' ? DEFAULT_DEPOSIT_RATIO : Number(balance?.deposit);
  return ratio >= 0 && ratio <= 100 ? String(Math.round(Number(plan.setup.price) * ratio / 100)) : '';
}

export function isValidDeposit(deposit:string): boolean {
  return deposit.trim() !== '' && Number(deposit) >= 0;
}

/**
 * 계약금(만원). 잘못 입력했으면 null
 */
export function getDeposit(plan:LoanPlan): number | null {
  const text = getDepositText(plan);
  return isValidDeposit(text) ? Math.round(Number(text)) : null;
}

export function isValidAmount(amount:string): boolean {
  const value = Number(amount);
  return amount.trim() !== '' && Number.isFinite(value) && value >= 0;
}

export function isValidYears(years:string): boolean {
  const value = Number(years);
  return Number.isInteger(value) && value >= 1 && value <= 50;
}

/**
 * 잔금대출 상환액(만원): 첫 달 내는 돈과 총 이자
 */
export function calcRepayment(principal:number, rate:number, years:number, method:BalanceMethod): {first:number; total:number} {
  const monthlyRate = rate / 1200;
  const months = years * 12;

  if (!(principal > 0) || !(months > 0)) return { first: 0, total: 0 };
  if (method === 'bullet') return { first: principal * monthlyRate, total: principal * monthlyRate * months };
  if (method === 'principal') {
    return { first: principal / months + principal * monthlyRate, total: principal * monthlyRate * (months + 1) / 2 };
  }
  const payment = monthlyRate ? principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months)) : principal / months;
  return { first: payment, total: payment * months - principal };
}

/**
 * 처음 설정 값으로 회차 만들기 - 값이 잘못되면 빈 배열
 */
export function makeRounds({price, ratio, count, first, gap}:LoanSetup): LoanRound[] {
  const total = Number(price) * Number(ratio) / 100;
  const length = Number(count);
  const months = Number(gap);

  if (!(total > 0) || Number(ratio) > 100 || !isValidDate(first)) return [];
  if (!Number.isInteger(length) || length < 1 || length > MAX_ROUNDS) return [];
  if (!Number.isInteger(months) || months < 1 || months > 24) return [];

  const amount = Math.round(total / length);
  if (amount < 1) return [];

  return Array.from({length}, (_, i) => ({ amount, date: addDate(first, i * months, 'month') ?? first, rate: '' }));
}

//회차에 적용되는 금리(연 %)
export function getRoundRate(plan:LoanPlan, round:LoanRound): number {
  return Number(round.rate || plan.rate) || 0;
}

/**
 * 실행일부터 입주일까지의 이자(만원) = 금액 × 금리 × 일수 ÷ 365
 */
export function getRoundInterest(plan:LoanPlan, round:LoanRound, moveInDate:string): number {
  const days = Math.max(0, getDateDiff(moveInDate, round.date) ?? 0);
  return round.amount * (getRoundRate(plan, round) / 100) * days / 365;
}

/**
 * 지금까지 실행된 회차의 한 달 이자(만원)
 */
export function getMonthlyInterest(plan:LoanPlan, today:string): number {
  return plan.rounds
    .filter((round) => round.date <= today)
    .reduce((sum, round) => sum + round.amount * (getRoundRate(plan, round) / 100) / 12, 0);
}

//만원 단위 금액 표시: 12365 -> '1억 2,365만원'
export function formatManwon(value:number): string {
  const total = Math.round(value);
  const eok = Math.floor(total / 10000);
  const rest = total % 10000;

  if (!eok) return `${rest.toLocaleString()}만원`;
  return rest ? `${eok}억 ${rest.toLocaleString()}만원` : `${eok}억원`;
}

//회차를 '대출' 할일로 만들기. 이미 있으면 중요 표시와 완료 여부는 유지한다
function toScheduleItem(round:LoanRound, index:number, old?:Item): Item {
  return {
    id: `${SCHEDULE_ID_PREFIX}${index + 1}`,
    type: 'task',
    title: `중도금 ${index + 1}회차 실행`,
    category: 'loan',
    dueDate: round.date,
    memo: `대출 금액 ${formatManwon(round.amount)}`,
    important: old?.important ?? false,
    completed: old?.completed ?? false,
  };
}

export function isLinkedItem(item:Item): boolean {
  return item.id.startsWith(SCHEDULE_ID_PREFIX);
}

//모든 회차가 일정에 있는지
export function isAllScheduled(items:Item[], rounds:LoanRound[]): boolean {
  const ids = new Set(items.map((item) => item.id));
  return rounds.every((_, i) => ids.has(`${SCHEDULE_ID_PREFIX}${i + 1}`));
}

/**
 * 회차 전체를 일정에 반영: 있는 것은 갱신, 없는 것은 추가, 남는 회차는 삭제
 */
export function syncAllRounds(items:Item[], rounds:LoanRound[]): Item[] {
  const others = items.filter((item) => !isLinkedItem(item));
  const linked = rounds.map((round, i) => toScheduleItem(round, i, items.find((item) => item.id === `${SCHEDULE_ID_PREFIX}${i + 1}`)));

  return [...others, ...linked];
}

/**
 * 회차 하나를 고쳤을 때: 일정에 있는 경우만 갱신
 */
export function syncRound(items:Item[], round:LoanRound, index:number): Item[] {
  return items.map((item) => item.id === `${SCHEDULE_ID_PREFIX}${index + 1}` ? toScheduleItem(round, index, item) : item);
}

/**
 * 입주 때 필요한 돈(만원). need가 음수면 남는 돈, 계산할 수 없으면 null
 */
export function getCashNeed(plan:LoanPlan, moveInDate:string) {
  const balance = plan.balance ?? DEFAULT_BALANCE;
  const price = Number(plan.setup.price);
  const middle = plan.rounds.reduce((sum, round) => sum + round.amount, 0);
  //후불제만 입주할 때 중도금 이자를 한꺼번에 낸다
  const interest = plan.interestType !== 'later' ? 0 : moveInDate
    ? plan.rounds.reduce((sum, round) => sum + getRoundInterest(plan, round, moveInDate), 0)
    : null;

  const deposit = getDeposit(plan);
  const isDepositValid = deposit !== null;
  const rest = price - (deposit ?? 0) - middle;
  const isOver = isDepositValid && rest < 0; //계약금 + 중도금이 분양가보다 큼
  const loan = isValidAmount(balance.amount) ? Number(balance.amount) : 0;
  const need = isDepositValid && !isOver && interest !== null ? middle + rest + interest - loan : null;

  return { middle, interest, rest: isDepositValid && !isOver ? rest : null, isOver, loan, need };
}

//취득세율(%): 6억 이하 1, 9억 초과 3, 그 사이는 계산식
export function getAcquisitionRate(price:number): number {
  if (price <= 60000) return 1;
  if (price > 90000) return 3;
  return Math.round((price / 30000 * 2 - 3) * 10000) / 10000;
}

//대출 계약 인지세: 금액 구간별 정액을 은행과 절반씩 낸다
export function getStampTax(loan:number): number {
  const total = loan <= 5000 ? 0 : loan <= 10000 ? 7 : loan <= 100000 ? 15 : 35;
  return total / 2;
}

/**
 * 등기·법무사 비용 입력칸의 값(원). 예전에 만원으로 저장한 값은 환산한다
 */
export function getExtraText(tax:TaxPlan): string {
  if (tax.extraWon !== undefined) return tax.extraWon;

  const manwon = tax.extra ?? '';
  return isValidAmount(manwon) && Number(manwon) > 0 ? String(Math.round(Number(manwon) * 10000)) : '';
}

/**
 * 1주택 기준 세금·비용(만원)
 */
export function calcTax(plan:LoanPlan) {
  const tax = plan.tax ?? DEFAULT_TAX;
  const price = Number(plan.setup.price);
  const { middle, loan } = getCashNeed(plan, '');

  const rate = getAcquisitionRate(price);
  const acquisition = price * rate / 100;
  const discount = tax.isFirst && price <= 120000 ? Math.min(200, acquisition) : 0;
  const education = acquisition * 0.1;
  const farm = tax.isLarge ? price * 0.002 : 0;
  const middleStamp = getStampTax(middle);
  const balanceStamp = getStampTax(loan);
  const extra = Number(getExtraText(tax)) / 10000;
  const total = acquisition - discount + education + farm + middleStamp + balanceStamp + extra;

  return { rate, acquisition, discount, education, farm, middleStamp, balanceStamp, extra, total };
}

export function getLinkedItem(items:Item[], id:string): Item | undefined {
  return items.find((item) => item.id === id);
}

//날짜가 정해진 대출 할일을 추가하거나 날짜를 맞춘다. 메모, 중요, 완료는 유지
export function syncDueItem(items:Item[], id:string, title:string, dueDate:string): Item[] {
  const old = getLinkedItem(items, id);
  const next: Item = {
    id,
    type: 'task',
    title,
    category: 'loan',
    dueDate,
    memo: old?.memo ?? '',
    important: old?.important ?? false,
    completed: old?.completed ?? false,
  };

  return old ? items.map((item) => item === old ? next : item) : [...items, next];
}
