'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';

import styles from '../components/ItemList/ItemList.module.css';
import emptyStyles from '../components/ItemList/EmptyState.module.css';

import ScheduleItemList from "../components/ItemList/ItemList";
import FabButton from '../components/Button/FabButton';
import Button from '../components/Button/Button';
import FilterModal, { Filter, DEFAULT_FILTER } from '../components/BottomModal/FilterModal';
import BottomNav from '../components/BottomNav/BottomNav';

import { loadJsonFromLocalStorage, saveJsonToLocalStorage } from '../util/LocalStorageUtil';
import { entriesOf } from '../util/RecordUtil';
import { getTodayString } from '../util/DateUtil';

import { TODO_LIST_STORAGE_KEY } from '../constants/storagekey';
import { SECTION, SectionKey } from '../constants/section';
import type { Item } from '../types/item';

// interface Item {
//   id: string;
//   type: 'event' | 'task';
//   title: string;
//   category: CategoryKey;
//   dueDate?: string;
//   dueTime?: string;
//   startDate?: string;
//   endDate?: string;
//   startTime?: string;
//   memo?: string;
//   important: boolean;
//   completed: boolean;
// };

function getTargetDate(item:Item): string {
  const date = item.type === 'task' ? item.dueDate : (item.endDate || item.startDate);
  return !date ? '' : date;
}

//목록 섹션 키
function getSectionKey(item:Item, today:string): SectionKey {
  const isTask = item.type === 'task';
  const date = getTargetDate(item);
  const isCompleted = isTask ? item.completed : (!date || date < today);
  
  if(isCompleted) return 'done'; //완료/지난 항목
  if(!date) return 'later' //이후
  if(isTask && date < today) return 'overDue'; //지난 할일
  if(date.slice(0,7) === today.slice(0,7)) return 'thisMonth'; //이번 달

  return 'later'; //이후
}

//섹션별 데이터 세팅
function groupBySection(items:Item[], today:string): Record<SectionKey, Item[]> {
  const emptySections: Record<SectionKey, Item[]> = Object.keys(SECTION).reduce((acc,key) => {
    acc[key as SectionKey] = [];
    return acc;
  }, {} as Record<SectionKey, Item[]>);

  for(const item of items){
    const key = getSectionKey(item, today);
    emptySections[key].push(item);
  }
  console.log(emptySections);

  return emptySections;
}

function isFilterOff(filter:Filter): boolean {
  return filter.category === DEFAULT_FILTER.category && filter.isDone === DEFAULT_FILTER.isDone;
}

export default function ScheduleItems() {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null); //modal
  const [filterType, setFilterType] = useState<'all' | 'event' | 'task'>('all');
  const [filter, setFilter] = useState<Filter>(DEFAULT_FILTER);
  const [itemList, setItemList] = useState<Item[]>([]);
  const [today, setToday] = useState('');
  const [isDoneOpen, setIsDoneOpen] = useState(false);

  useEffect(() => {
    setToday(getTodayString());

    const loadItems = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);

    console.log(loadItems);

    if(loadItems){
      setItemList(loadItems);
    } 
  },[]);

  //type필터/정렬
  const filterTypeList = useMemo(
    () => itemList
    .filter((item) => filterType === 'all' || item.type === filterType)
    .filter((item) => filter.category === 'all' || item.category === filter.category)
    .sort((a_item,b_item) => {
      const a_date = getTargetDate(a_item);
      const b_date = getTargetDate(b_item);
      
      if(!a_date && !b_date) return 0;
      if(!a_date) return -1;
      if(!b_date) return 1;

      return a_date.localeCompare(b_date);
    }),
  [itemList, filterType, filter]);

  //{section:[], ...}
  const groupSections = useMemo(() => groupBySection(filterTypeList, today), [filterTypeList, today]);

  const visibleCount = entriesOf(SECTION).reduce((sum, [key]) => (key === 'done' && !filter.isDone) ? sum : sum + groupSections[key].length, 0);

  const handleFilterApply = (next:Filter) => {
    setFilter(next);
    modalRef.current?.close();
  };

  const handleCheckedComplete = (id:string) => {
    const changeList = itemList.map((item) => item.id === id ? {...item, completed : !item.completed} : item);
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeList);
    setItemList(changeList);
  };

  return (
    <>
    <div className={styles.listScreen}>
      <header className={styles.listHeader}>
        <h1 className={styles.listTitle}>일정</h1>
        <button className={styles.filterButton} type="button" data-active={!isFilterOff(filter)} aria-haspopup="dialog" onClick={() => modalRef.current?.showModal()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
          필터
        </button>
      </header>

      <div className={styles.filterBar}>
        <div className={styles.typeFilter} role="group" aria-label="유형 필터">
          <button className={styles.typeFilterButton} type="button" aria-pressed={filterType === 'all'} onClick={() => setFilterType('all')}>전체</button>
          <button className={styles.typeFilterButton} type="button" aria-pressed={filterType === 'event'} onClick={() => setFilterType('event')}>일정</button>
          <button className={styles.typeFilterButton} type="button" aria-pressed={filterType === 'task'} onClick={() => setFilterType('task')}>할일</button>
        </div>
      </div>

      <main className={styles.listBody}>
        {itemList.length < 1 &&
          <div className={emptyStyles.empty}>
            <p className={emptyStyles.emptyTitle}>등록한 일정이 없어요</p>
            <p className={emptyStyles.emptyText}>옵션 선택 마감일부터 등록해 보세요.</p>
            <Button type='button' variant='primary' onClick={() => router.push('/items/new')}>일정 등록</Button>
          </div>
        }
        {itemList.length > 0 && visibleCount < 1 && 
          <div className={emptyStyles.empty}>
            <p className={emptyStyles.emptyTitle}>조건에 맞는 항목이 없어요</p>
            <p className={emptyStyles.emptyText}>유형이나 카테고리를 바꿔 보세요.</p>
            <Button type='button' variant='outline' onClick={() => {setFilter(DEFAULT_FILTER); setFilterType('all');}}>필터 초기화</Button>
          </div>
        }

        { visibleCount > 0 &&
          entriesOf(SECTION).map(([key, val]) => {
          const items:Item[] = groupSections[key];
          
          if(items.length < 1) return;

          return (
          <section className={styles.listSection} key={key}>
            { key === 'done' && filter.isDone &&
            <button className={styles.doneToggle} type="button" aria-expanded={isDoneOpen} onClick={() => setIsDoneOpen(!isDoneOpen)}>
              {val} {items.length}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
            </button>
            }
            { key !== 'done' &&
            <h2 className={styles.listSectionTitle} data-tone={key === 'overDue' ? 'overdue' : undefined}>{val} {items.length}</h2>
            }
            { ((key === 'done' && filter.isDone && isDoneOpen) || key !== 'done') && 
              <ScheduleItemList items={items} section={key} today={today} onCheckedComplete={handleCheckedComplete}></ScheduleItemList>
            }
          </section>
          )}
        )}
      </main>
    </div>
    <FilterModal key={JSON.stringify(filter)} ref={modalRef} value={filter} onApply={handleFilterApply} onClose={() => modalRef.current?.close()}/>
    {itemList.length > 0 &&
    <FabButton href="/items/new"/>
    }
    <BottomNav />
    </>
  );
}
