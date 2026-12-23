'use client';

import { useState, useEffect, useMemo, useRef } from 'react';

import styles from '../components/Calendar/Calendar.module.css';

import { getTodayString, formatDate, addDate, getCalendarDays, getMonth, getDate, isSameDate } from '../util/DateUtil';
import { loadJsonFromLocalStorage, saveJsonToLocalStorage } from '../util/LocalStorageUtil';
import { TODO_LIST_STORAGE_KEY } from '../constants/storagekey';

import IconButton from '../components/Button/IconButton';
import ScheduleItemList from '../components/ItemList/ItemList';
import CalendarPicker from '../components/Calendar/CalendarPicker';
import BottomNav from '../components/BottomNav/BottomNav';

import type { Item } from '../types/item';
import Link from 'next/link';

export function isItemOnDate(item:Item, date:string): boolean{
  const startDate = item.type === 'task' ? item.dueDate : item.startDate;
  const endDate = item.type === 'task' ? item.dueDate : (item.endDate || item.startDate);
  
  if(!startDate || !endDate) return false;
  
  return date >= startDate && date <= endDate;
}

export default function ItemFormPage() {
  const modalRef = useRef<HTMLDialogElement>(null); //modal
  const [today, setToday] = useState('');
  const [selected, setSelected] = useState('');
  const [baseDay, setBaseDay] = useState('');
  const [itemList, setItemList] = useState<Item[]>([]);

  const MAX_MARKS = 4;
  const SHOW_MARKS = 3;

  const handleChangeMonth = (amount:number) => {
    const targetMonth = addDate(baseDay, amount, 'month');

    if(targetMonth !== null){
      setBaseDay(formatDate(targetMonth, 'YYYY-MM-01'));
    }
  };

  const handleDayChange = (day:string) => {
    if(getMonth(day) !== getMonth(baseDay)){
      handleChangeMonth(day > baseDay ? 1 : -1);
    }
    setSelected(day);
  };

  const scheduleItemList = useMemo(
    () => itemList
    .filter((item) => isItemOnDate(item,selected))
    // .sort((a_item,b_item) => {
    //   const a_date = getTargetDate(a_item);
    //   const b_date = getTargetDate(b_item);
      
    //   if(!a_date && !b_date) return 0;
    //   if(!a_date) return -1;
    //   if(!b_date) return 1;
    //   return a_date.localeCompare(b_date);
    // })
    , [itemList, selected]);

  const handleCheckedComplete = (id:string) => {
    const changeList = itemList.map((item) => item.id === id ? {...item, completed : !item.completed} : item);
    saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeList);
    setItemList(changeList);
  };
  
  const handlePickerApply = (date:string) => {
    setBaseDay(date);
    modalRef.current?.close();
  };

  useEffect(() => {
    const todayStr = getTodayString();
    setToday(todayStr);
    setSelected(todayStr);
    setBaseDay(todayStr);
    const loadItems = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);

    if(loadItems){
      setItemList(loadItems);
    } 
  },[]);

  return (
    <>
    <div className={styles.calendarScreen}>
      <header className={styles.calendarHeader}>
        <h1 className={styles.calendarTitle}>
          <button className={styles.titleButton} type="button" aria-label="연·월 선택" aria-haspopup="dialog" onClick={() => modalRef.current?.showModal()}>
            {formatDate(baseDay, 'YYYY년 MM월')}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        </h1>
        <div className={styles.monthNav}>
          <IconButton onClick={() => { handleChangeMonth(-1); }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
          </IconButton>
          <IconButton onClick={() => { handleChangeMonth(1); }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </IconButton>
        </div>
      </header>

      <div className={styles.quickBar}>
        <button className={styles.quickButton} type="button" onClick={() => {setSelected(today); setBaseDay(today);}}>오늘</button>
        {/* <button className={styles.quickButton} type="button">입주 예정월</button> */}
      </div>

      <div className={styles.calendarPanel}>
        <div className={styles.weekdays} aria-hidden="true">
          <span className={styles.weekday}>일</span>
          <span className={styles.weekday}>월</span>
          <span className={styles.weekday}>화</span>
          <span className={styles.weekday}>수</span>
          <span className={styles.weekday}>목</span>
          <span className={styles.weekday}>금</span>
          <span className={styles.weekday}>토</span>
        </div>
        <div className={styles.days}>
          {
          getCalendarDays(baseDay).map((d) => {
            const dayItems = itemList.filter((item) => isItemOnDate(item, d));
            const showItems = dayItems.length > MAX_MARKS ? dayItems.slice(0, SHOW_MARKS) : dayItems;
            const rest = dayItems.length - showItems.length;
            
            return (
              <button
                key={d}
                className={styles.day}
                type="button"
                aria-pressed={isSameDate(d, selected)}
                aria-current={isSameDate(d, today)}
                data-outside={getMonth(d) !== getMonth(baseDay)}
                onClick={() => { handleDayChange(d); }}
              >
                <span className={styles.dayNumber}>{getDate(d)}</span>
                <span className={styles.dayMarks} aria-hidden="true">
                { showItems.map((item:Item) => (
                  <span key={item.id} className={styles.mark} data-category={item.category}></span>
                )) 
                }
                { rest > 0 && <span className={styles.markMore}>+{rest}</span>}
                  {/* <svg class="markStar" data-category="option" width="10" height="10" viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg><span class="mark" data-category="movein"></span><span class="mark" data-category="etc"></span><span class="markMore">+2</span> */}
                </span>
              </button>
            )})
          }
        </div>
      </div>


      <main className={styles.detail}>
        <div className={styles.detailHeader}>
          <h2 className={styles.detailTitle}>
            {formatDate(selected, 'MM월 D일 (dd)')}
            {/* <span className={styles.detailDday} data-tone="past">D+5</span> */}
          </h2>
          <Link className={styles.addButton} type="button" href="/items/new">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </Link>
        </div>
        { scheduleItemList.length == 0 && 
        <p className={styles.detailEmpty}>이 날짜에 등록한 항목이 없어요</p>
        }
        { scheduleItemList.length > 0 && 
        <ScheduleItemList items={scheduleItemList} section={'later'} today={today} onCheckedComplete={handleCheckedComplete}></ScheduleItemList>
        }
      </main>

    </div>
    {
      baseDay &&
      <CalendarPicker
        key={JSON.stringify(baseDay)}
        ref={modalRef}
        today={today}
        baseDate={baseDay}
        onApply={handlePickerApply}
        onClose={() => modalRef.current?.close()}/>
    }
    <BottomNav />
    </>
  );
}
