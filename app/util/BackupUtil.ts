import { saveJsonToLocalStorage, loadJsonFromLocalStorage } from './LocalStorageUtil';
import { isValidDate } from './DateUtil';

import { CATEGORY } from '../constants/category';
import { TODO_LIST_STORAGE_KEY, MOVE_IN_DATE_STORAGE_KEY, LOAN_STORAGE_KEY, COST_STORAGE_KEY } from '../constants/storagekey';

import type { Item } from '../types/item';
import type { Cost, CostData } from '../types/cost';
import { COST_CATEGORY } from './CostUtil';
import type { BalancePlan, LoanPlan, TaxPlan } from '../types/loan';

const BACKUP_APP = 'move-in-planner'; //다른 앱의 JSON 파일을 걸러낸다
const BACKUP_VERSION = 1; //저장 형식이 바뀌면 올린다

export interface BackupData {
  app: string;
  version: number;
  exportedAt: string;
  moveInDate: string;
  items: Item[];
  loan?: LoanPlan | null; //대출 기능이 생기기 전에 만든 파일에는 없다
  costs?: CostData | null; //비용 기능이 생기기 전에 만든 파일에는 없다
}

/**
 * 지금 저장된 데이터
 */
export function createBackup(today:string): BackupData {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: today,
    moveInDate: loadJsonFromLocalStorage<string>(MOVE_IN_DATE_STORAGE_KEY, ''),
    items: loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []),
    loan: loadJsonFromLocalStorage<LoanPlan | null>(LOAN_STORAGE_KEY, null),
    costs: loadJsonFromLocalStorage<CostData | null>(COST_STORAGE_KEY, null),
  };
}

/**
 * 백업 데이터를 JSON 파일로 내려받기
 */
export function downloadBackup(data:BackupData) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');

  link.href = url;
  link.download = `ipju-backup-${data.exportedAt}.json`;
  link.click();
  //바로 해제하면 일부 브라우저에서 내려받기가 취소된다
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isOptionalDate(value:unknown): boolean {
  return value === undefined || value === '' || (typeof value === 'string' && isValidDate(value));
}

//화면이 그릴 수 있는 항목인지 확인
function isItem(value:unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;

  return typeof item.id === 'string'
    && typeof item.title === 'string'
    && (item.type === 'task' || item.type === 'event')
    && typeof item.category === 'string' && Object.hasOwn(CATEGORY, item.category)
    && typeof item.important === 'boolean'
    && typeof item.completed === 'boolean'
    && [item.dueDate, item.startDate, item.endDate].every(isOptionalDate)
    && [item.dueTime, item.startTime, item.memo].every((text) => text === undefined || typeof text === 'string');
}

function isLoanPlan(value:unknown): boolean {
  if (value === undefined || value === null) return true;
  const plan = value as LoanPlan;

  return typeof plan.rate === 'string'
    && ['later', 'self', 'free'].includes(plan.interestType)
    && typeof plan.setup === 'object' && plan.setup !== null
    && [plan.setup.price, plan.setup.ratio, plan.setup.count, plan.setup.first, plan.setup.gap].every((text) => typeof text === 'string')
    && Array.isArray(plan.rounds)
    && plan.rounds.every((round) => typeof round?.amount === 'number'
      && typeof round.date === 'string' && isValidDate(round.date)
      && typeof round.rate === 'string')
    && isBalancePlan(plan.balance)
    && isTaxPlan(plan.tax);
}

//세금 정보는 없을 수 있다
function isTaxPlan(value:unknown): boolean {
  if (value === undefined) return true;
  const tax = value as TaxPlan | null;

  return typeof tax === 'object' && tax !== null
    && typeof tax.isLarge === 'boolean' && typeof tax.isFirst === 'boolean'
    && [tax.extra, tax.extraWon].every((text) => text === undefined || (typeof text === 'string' && !Number.isNaN(Number(text))));
}

//잔금 정보는 없을 수 있다
function isBalancePlan(value:unknown): boolean {
  if (value === undefined) return true;
  const balance = value as BalancePlan | null;

  return typeof balance === 'object' && balance !== null
    && ['equal', 'principal', 'bullet'].includes(balance.method)
    && [balance.amount, balance.rate, balance.years].every((text) => typeof text === 'string')
    && [balance.deposit, balance.depositAmount].every((text) => text === undefined || typeof text === 'string');
}

function isCostData(value:unknown): boolean {
  if (value === undefined || value === null) return true;
  const data = value as CostData;

  return (data.unit === undefined || data.unit === 'won')
    && typeof data.budget === 'number'
    && typeof data.depositPaid === 'boolean'
    && Array.isArray(data.items)
    && data.items.every((cost:Cost) => typeof cost?.id === 'string'
      && typeof cost.name === 'string'
      && typeof cost.amount === 'number'
      && Object.hasOwn(COST_CATEGORY, cost.category)
      && typeof cost.date === 'string' && isOptionalDate(cost.date)
      && typeof cost.paid === 'boolean');
}

/**
 * 파일 내용을 백업 데이터로 변환 - 형식이 맞지 않으면 null
 */
export function parseBackup(text:string): BackupData | null {
  try{
    const data = JSON.parse(text) as BackupData;
    const isValid = data.app === BACKUP_APP
      && data.version === BACKUP_VERSION
      && isValidDate(data.exportedAt)
      && typeof data.moveInDate === 'string' && isOptionalDate(data.moveInDate)
      && Array.isArray(data.items) && data.items.every(isItem)
      && isLoanPlan(data.loan)
      && isCostData(data.costs);

    return isValid ? data : null;
  }catch(e){
    console.error(e);
    return null;
  }
}

/**
 * 저장된 데이터를 백업 내용으로 덮어쓰기 - 중간에 실패하면 원래대로 되돌리고 false
 */
export function restoreBackup(data:BackupData): boolean {
  const before = createBackup(data.exportedAt);

  if (!saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, data.items)) return false;
  if (!saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, data.moveInDate)) {
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, before.items);
    return false;
  }
  //파일에 대출 정보가 아예 없으면 지금 정보를 그대로 둔다
  if (data.loan !== undefined && !saveJsonToLocalStorage(LOAN_STORAGE_KEY, data.loan)) {
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, before.items);
    saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, before.moveInDate);
    return false;
  }
  if (data.costs !== undefined && !saveJsonToLocalStorage(COST_STORAGE_KEY, data.costs)) {
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, before.items);
    saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, before.moveInDate);
    saveJsonToLocalStorage(LOAN_STORAGE_KEY, before.loan);
    return false;
  }
  return true;
}
