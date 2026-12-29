export const LOCAL_STORAGE_CHANGE_EVENT = 'local-storage-change'; //저장한 뒤 useLocalStorage에 알리는 이벤트

//로컬 스토리지 저장 - 성공하면 true, 실패하면 false
export function saveJsonToLocalStorage<T>(key:string, value:T): boolean {
  try{
    window.localStorage.setItem(key, JSON.stringify(value));
  }catch(e){
    console.error(e);
    return false;
  }
  window.dispatchEvent(new Event(LOCAL_STORAGE_CHANGE_EVENT));
  return true;
}

//로컬 스토리지에 저장된 문자열 그대로 읽기
export function readLocalStorage(key:string): string | null {
  try{
    return window.localStorage.getItem(key);
  }catch(e){
    console.error(e);
    return null;
  }
}

//JSON 문자열 변환 - 값이 없거나 잘못된 형식이면 defaultValue
export function parseJson<T>(json:string | null, defaultValue:T): T {
  try{
    return !json ? defaultValue : JSON.parse(json) as T;
  }catch(e){
    console.error(e);
    return defaultValue;
  }
}

//로컬 스토리지에서 JSON 데이터 호출
export function loadJsonFromLocalStorage<T>(key:string, defaultValue:T): T{
  return parseJson(readLocalStorage(key), defaultValue);
}
