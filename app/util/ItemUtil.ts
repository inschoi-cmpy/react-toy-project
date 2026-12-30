import type { Item } from '../types/item';

/**
 * 진행 중인 기간 일정인지 확인 (시작일이 지났고 종료일이 오늘 이후)
 */
export function isOngoing(item:Item, today:string): boolean {
  return item.type === 'event' && !!item.startDate && !!item.endDate && item.startDate < today && item.endDate >= today;
}

/**
 * 분류·정렬·D-day 계산의 기준 날짜
 * - 할일: 마감일
 * - 시작 전이거나 오늘 시작하는 일정: 시작일
 * - 이미 시작한 일정: 종료일 (없으면 시작일)
 */
export function getTargetDate(item:Item, today:string): string {
  if(item.type === 'task') return item.dueDate || '';
  if(item.startDate && item.startDate >= today) return item.startDate;

  return item.endDate || item.startDate || '';
}

/**
 * 날짜순 비교. 같은 날은 중요 → 시간순 (시간이 없으면 뒤로)
 * 일정은 시작일 기준이라 진행 중인 일정이 앞에 온다
 */
export function compareItems(a:Item, b:Item): number {
  const dateOf = (item:Item) => (item.type === 'task' ? item.dueDate : item.startDate) || '';
  const timeOf = (item:Item) => (item.type === 'task' ? item.dueTime : item.startTime) || '99:99';

  return dateOf(a).localeCompare(dateOf(b))
    || Number(b.important) - Number(a.important)
    || timeOf(a).localeCompare(timeOf(b));
}

/**
 * 항목이 해당 월에 걸쳐 있는지 확인
 * @param month 'YYYY-MM'
 */
export function isItemInMonth(item:Item, month:string): boolean {
  const start = (item.type === 'task' ? item.dueDate : item.startDate) || '';
  const end = (item.type === 'task' ? item.dueDate : (item.endDate || item.startDate)) || '';

  if(!start || !end) return false;

  return start.slice(0,7) <= month && end.slice(0,7) >= month;
}

/**
 * 해당 날짜에 걸쳐 있는 항목인지 확인
 */
export function isItemOnDate(item:Item, date:string): boolean{
  const startDate = item.type === 'task' ? item.dueDate : item.startDate;
  const endDate = item.type === 'task' ? item.dueDate : (item.endDate || item.startDate);
  
  if(!startDate || !endDate) return false;
  
  return date >= startDate && date <= endDate;
}
