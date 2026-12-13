//Record<> 값을 key,value 배열 형태로 리턴
export function entriesOf<K extends PropertyKey, V>(record:Record<K,V>): [K, V][]{ //[K,V](튜플) 배열
  return Object.entries(record) as [K, V][];
}