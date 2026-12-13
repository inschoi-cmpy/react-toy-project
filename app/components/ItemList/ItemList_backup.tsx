'use client';

import { ReactNode, useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import styles from './ItemList.module.css';
import emptyStyles from './EmptyState.module.css';
import formStyles from './../ItemForm/ItemForm.module.css';

import Button from '../Button/Button';
import FilterModal, { Filter, DEFAULT_FILTER } from '../BottomModal/FilterModal';

import { loadJsonFromLocalStorage, saveJsonToLocalStorage } from '../../util/LocalStorageUtil';
import { entriesOf } from '../../util/RecordUtil';
import { formatWithDayjs, formatDDay, getTodayString } from '../../util/DateUtil';

import { TODO_LIST_STORAGE_KEY } from '../../constants/storagekey';
import { CATEGORY, CategoryKey } from '../../constants/category';
import { SECTION, SectionKey } from '../../constants/section';

interface Item {
  id: string;
  type: 'event' | 'task';
  title: string;
  category: CategoryKey;
  dueDate?: string;
  dueTime?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  memo?: string;
  important: boolean;
  completed: boolean;
};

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

//list D-day 표기
function getDdayLabel(item:Item, today:string): ReactNode{
  const renderLabel = () => {
    if(item.type === 'event' && !!item.startDate && !!item.endDate && (item.startDate < today && item.endDate >= today)){
      return (
        <span className={styles.itemDday}>
          <span>진행 중</span>
          <span className={styles.itemDdaySub}>종료 {formatDDay(item.endDate, today)}</span>
        </span>
      );
    }
    
    return (
      <span className={styles.itemDday}> 
        <span>{formatDDay(getTargetDate(item), today)}</span>
      </span>
    )
  };
  return renderLabel();
}

function getDataStatus(section:SectionKey, item:Item, today:string): string {
  const isToday = getTargetDate(item) === today;
  const isRangeDate = item.type === 'event' && !!item.startDate && !!item.endDate && (item.startDate < today && item.endDate >= today);

  if(section === 'overDue') return 'overdue';
  if(section === 'thisMonth'){
    if(isToday && isRangeDate) return 'ongoing';
    return isToday ? 'today' : 'ongoing';
  }
  if(section === 'later') return 'upcoming';

  return 'done';
}

//const DEFAULT_FILTER: Filter = { category: 'all', isDone: true};

function isFilterOff(filter:Filter): boolean {
  return filter.category === DEFAULT_FILTER.category && filter.isDone === DEFAULT_FILTER.isDone;
}

export default function ItemList() {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null); //modal
  const [filterType, setFilterType] = useState<'all' | 'event' | 'task'>('all');
  const [filter, setFilter] = useState<Filter>(DEFAULT_FILTER);
  const [ItemList, setItemList] = useState<Item[]>([]);
  const [today, setToday] = useState('');
  const [isDoneOpen, setIsDoneOpen] = useState(false);

  useEffect(() => {
    setToday(getTodayString());

    const loadItems = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);

    if(loadItems){
      setItemList(loadItems);
    } 
  },[]); //filterType

  //type필터/정렬
  const filterTypeList = useMemo(
    () => ItemList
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
  [ItemList, filterType, filter]);

  //{section:[], ...}
  const groupSections = useMemo(() => groupBySection(filterTypeList, today), [filterTypeList, today]);

  const handleCheckComplete = (id:string) => {
    const changeList = ItemList.map((item) => item.id === id ? {...item, completed : !item.completed} : item);
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeList);
    setItemList(changeList);
  };

  const handleFilterApply = (next:Filter) => {
    setFilter(next);
    modalRef.current?.close();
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
        {ItemList.length < 1 && isFilterOff(filter) &&
          <div className={emptyStyles.empty}>
            <p className={emptyStyles.emptyTitle}>등록한 일정이 없어요</p>
            <p className={emptyStyles.emptyText}>옵션 선택 마감일부터 등록해 보세요.</p>
            <Button type='button' variant='primary'>일정 등록</Button>
          </div>
        }
        {ItemList.length < 1 && !isFilterOff(filter) && 
          <div className={emptyStyles.empty}>
            <p className={emptyStyles.emptyTitle}>조건에 맞는 항목이 없어요</p>
            <p className={emptyStyles.emptyText}>유형이나 카테고리를 바꿔 보세요.</p>
            <Button type='button' variant='outline'>필터 초기화</Button>
          </div>
        }

        { ItemList.length > 0 &&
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
            <ul className={styles.list}>
              { items.map((item:Item) => (
              <li key={item.id} className={styles.listItem} data-status={getDataStatus(key, item, today)}>
                { item.type === 'event' &&
                <span className={styles.itemIcon}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="일정"><path d="M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4"/></svg>
                </span>
                }
                { item.type === 'task' &&
                <label className={styles.itemCheck}>
                  <input
                    className={styles.itemCheckbox}
                    type="checkbox"
                    checked={item.completed ?? false}
                    onChange={() => handleCheckComplete(item.id)}
                  />
                </label>
                }
                <Link className={styles.itemLink} href={`/items/${item.id}/edit`}>
                  <span className={styles.itemMain}>
                    <span className={styles.itemTitleRow}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      {item.important &&
                      <svg className={styles.itemStar} width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="중요"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>
                      }
                    </span>
                    <span className={styles.itemMeta}>
                      <span className={formStyles.chipDot} data-category={item.category} aria-hidden="true"></span>
                      {CATEGORY[item.category]} · {item.type === 'task' ? formatWithDayjs(item.dueDate) : (
                        item.endDate ? `${formatWithDayjs(item.startDate)} ~ ${formatWithDayjs(item.endDate)}` : formatWithDayjs(item.startDate)
                      )} {item.type === 'task' ? item.dueTime : item.startTime}
                    </span>
                  </span>
                  {getDdayLabel(item, today)}
                </Link>
              </li>
              )) }
            </ul>
            }
          </section>
          )}
        )}
      </main>
    </div>
    <FilterModal ref={modalRef} value={filter} onApply={handleFilterApply} onClose={() => modalRef.current?.close()}/>
    </>
  );
}