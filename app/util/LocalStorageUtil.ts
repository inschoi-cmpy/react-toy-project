//로컬 스토리지 저장
export function saveJsonToLocalStorage<T>(key:string, value:T): void {
  try{
    window.localStorage.setItem(key, JSON.stringify(value));
  }catch(e){
    console.error(e);
  }
}

//로컬 스토리지에서 JSON 데이터 호출
export function loadJsonFromLocalStorage<T>(key:string, defaultValue:T): T{
  try{
    const item = window.localStorage.getItem(key);

    return !item ? defaultValue : JSON.parse(item) as T;
  }catch(e){
    console.error(e);
    return defaultValue;
  }
}