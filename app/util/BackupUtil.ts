import { saveJsonToLocalStorage, loadJsonFromLocalStorage } from './LocalStorageUtil';
import { isValidDate } from './DateUtil';

import { CATEGORY } from '../constants/category';
import { TODO_LIST_STORAGE_KEY, MOVE_IN_DATE_STORAGE_KEY } from '../constants/storagekey';

import type { Item } from '../types/item';

const BACKUP_APP = 'move-in-planner'; //다른 앱의 JSON 파일을 걸러낸다
const BACKUP_VERSION = 1; //저장 형식이 바뀌면 올린다

export interface BackupData {
  app: string;
  version: number;
  exportedAt: string;
  moveInDate: string;
  items: Item[];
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
      && Array.isArray(data.items) && data.items.every(isItem);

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
  return true;
}
