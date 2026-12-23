import dayjs, { ManipulateType, Dayjs, OpUnitType } from 'dayjs';
import 'dayjs/locale/ko';

dayjs.locale('ko');

export type DateInput = string | Date | dayjs.Dayjs | null | undefined;
export const DEFAULT_FORMAT = 'YYYY-MM-DD';

/**
 * 오늘 날짜 가져오기 - 'YYYY-MM-DD' 형식
 * @returns string - today
 */
export function getTodayString(format=DEFAULT_FORMAT): string {
  return dayjs().format(format);
}

/**
 * 월 (1~12). dayjs의 month()는 0-based라 +1 해서 반환
 */
export function getMonth(date: DateInput): number | null {
  if (!isValidDate(date)) return null;
  return dayjs(date).month() + 1;
}

/**
 * 일 (1~31)
 */
export function getDate(date: DateInput): number | null {
  if (!isValidDate(date)) return null;
  return dayjs(date).date();
}

export function getLastDay(date: DateInput): string {
  return formatDate(dayjs(date).endOf('month'));
}

/**
 * 두 날짜가 같은 단위인지 비교
 */
export function isSameDate(
  dateA: DateInput,
  dateB: DateInput,
  unit: OpUnitType = 'day'
): boolean {
  if (!isValidDate(dateA) || !isValidDate(dateB)) return false;
  return dayjs(dateA).isSame(dayjs(dateB), unit);
}

/**
 * 유효한 날짜인지 확인
 * @param date 
 * @returns boolean
 */
export function isValidDate(date: DateInput): boolean {
  if (!date) return false;
  return dayjs(date).isValid();
}

/**
 * 날짜 포맷팅 (기본값: 'YYYY-MM-DD')
 * @param date 
 * @param format 
 * @param fallback 
 * @returns string
 */
export function formatDate(date: DateInput, format=DEFAULT_FORMAT, fallback='-'): string {
  if (!isValidDate(date)) return fallback;
  return dayjs(date).format(format);
}

/**
 * '2026-11-24' -> '11.24 (수)'
 * @param dateStr 
 * @returns string
 */
export function formatWithDayjs(dateStr?: string): string {
if (!dateStr) return '';

  const parsed = dayjs(dateStr).locale('ko');
  if (!parsed.isValid()) return dateStr;

  const isAfterCurrentYear = (parsed.year() > dayjs().year()) || (parsed.year() < dayjs().year());
  const formatPattern = isAfterCurrentYear ? 'YY.MM.DD (dd)' : 'MM.DD (dd)';
  return parsed.format(formatPattern);
}

/**
 * 오늘(자정) 기준 목표일까지 남은 일수 계산
 * - 양수: 미래 (D-3 -> 3)
 * - 0: 오늘 (D-Day -> 0)
 * - 음수: 과거 (D+2 -> -2)
 * - 유효하지 않은 날짜: null
 * @param targetDate 
 * @returns number | null
 */
export function getDiffDaysFromToday(targetDate: DateInput, today:DateInput): number | null {
  if (!isValidDate(targetDate)) return null;

  const target = dayjs(targetDate).startOf('day');

  return target.diff(today, 'day');
}

/**
 * D-Day 문자열 반환 ('D-3' | 'D-Day' | 'D+2' | fallback)
 * @param targetDate 
 * @param fallback 
 * @returns string
 */
export function formatDDay(targetDate: DateInput, today: DateInput, fallback = '-'): string {
  const diff = getDiffDaysFromToday(targetDate, today);
  if (diff === null) return fallback;

  if (diff === 0) return 'D-DAY';
  if (diff > 0) return `D-${diff}`;
  return `D+${Math.abs(diff)}`;
}

/**
 * 날짜 더하기 / 빼기 (기본 단위: 'day')
 * @param date 
 * @param amount 
 * @param unit 
 * @param format 
 * @returns string | null
 */
export function addDate(
  date: DateInput,
  amount: number,
  unit: ManipulateType = 'day',
  format = DEFAULT_FORMAT
): string | null {
  if (!isValidDate(date)) return null;
  return dayjs(date).add(amount, unit).format(format);
}

/**
 * 두 날짜 사이의 차이 계산 (dateA - dateB)
 * @param dateA 
 * @param dateB 
 * @param unit 
 * @returns number | null
 */
export function getDateDiff(
  dateA: DateInput,
  dateB: DateInput,
  unit: 'day' | 'month' | 'year' | 'hour' | 'minute' = 'day'
): number | null {
  if (!isValidDate(dateA) || !isValidDate(dateB)) return null;

  if (unit === 'day') {
    return dayjs(dateA).startOf('day').diff(dayjs(dateB).startOf('day'), 'day');
  }
  return dayjs(dateA).diff(dayjs(dateB), unit);
}

export function getCalendarDays(today: DateInput, format=DEFAULT_FORMAT): string[]{
  if(!isValidDate(today)) return [];

  const first = dayjs(today).startOf('month');
  const start = first.subtract(first.day(), 'day');

  return Array.from({length: 42}, (_, i) => start.add(i, 'day').format(format));
}
