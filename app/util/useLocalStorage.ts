import { useMemo, useSyncExternalStore } from 'react';

import { LOCAL_STORAGE_CHANGE_EVENT, parseJson, readLocalStorage } from './LocalStorageUtil';
import { getTodayString } from './DateUtil';

import { TODO_LIST_STORAGE_KEY } from '../constants/storagekey';

import type { Item } from '../types/item';

const NO_ITEMS: Item[] = []; //렌더링마다 새 배열을 만들지 않도록 밖에 둔다

//값이 바뀔 수 있는 때를 React에 알린다: 이 탭에서 저장(직접 만든 이벤트), 다른 탭에서 저장(storage)
function subscribeStorage(onChange: () => void) {
  window.addEventListener(LOCAL_STORAGE_CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);

  return () => {
    window.removeEventListener(LOCAL_STORAGE_CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

//앱을 켜 둔 채 날짜가 바뀐 경우: 화면으로 돌아왔을 때 다시 확인한다
function subscribeToday(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);

  return () => document.removeEventListener('visibilitychange', onChange);
}

/**
 * 로컬 스토리지 값 읽기. saveJsonToLocalStorage로 저장하면 화면도 자동으로 바뀐다
 * - 서버에는 로컬 스토리지가 없으므로 첫 렌더링에서는 defaultValue를 반환한다
 * @param defaultValue 배열이나 객체는 컴포넌트 밖에 선언한 값을 넘긴다
 */
export function useLocalStorage<T>(key:string, defaultValue:T): T {
  const json = useSyncExternalStore(subscribeStorage, () => readLocalStorage(key), () => null);

  return useMemo(() => parseJson(json, defaultValue), [json, defaultValue]);
}

/**
 * 저장된 할일/일정 목록
 */
export function useItemList(): Item[] {
  return useLocalStorage(TODO_LIST_STORAGE_KEY, NO_ITEMS);
}

/**
 * 오늘 날짜 'YYYY-MM-DD'. 빈 값이면 아직 저장된 데이터를 읽기 전
 */
export function useToday(): string {
  return useSyncExternalStore(subscribeToday, () => getTodayString(), () => '');
}
