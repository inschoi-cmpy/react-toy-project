'use client';

import { useState, useEffect } from 'react';

import styles from '../components/Calendar/Calendar.module.css';

import { getTodayString, formatDate, getCalendarDays, getMonth, getDate, isSameDate, DEFAULT_FORMAT } from '../util/DateUtil';

export default function ItemFormPage() {
  const [today, setToday] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    const today = getTodayString();
    setToday(today);
    setSelected(today);
    console.log(today);
    console.log(getCalendarDays(today));

    // const loadItems = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);

    // console.log(loadItems);

    // if(loadItems){
    //   setItemList(loadItems);
    // } 
  },[]);

  return (
    <div className={styles.calendarScreen}>
      <header className={styles.calendarHeader}>
        <h1 className={styles.calendarTitle}>
          <button className={styles.titleButton} type="button" aria-label="연·월 선택" aria-haspopup="dialog">
            {formatDate(today, 'YYYY년 MM월')}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        </h1>
        <div className={styles.monthNav}>
          <button className={styles.iconButton} type="button" aria-label="이전 달">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button className={styles.iconButton} type="button" aria-label="다음 달">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        </div>
      </header>

      <div className={styles.quickBar}>
        <button className={styles.quickButton} type="button">오늘</button>
        <button className={styles.quickButton} type="button">입주 예정월</button>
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
          {getCalendarDays(today).map((d) => (
            <button
              key={d}
              className={styles.day}
              type="button"
              aria-pressed={isSameDate(d, selected)}
              aria-current={isSameDate(d, today)}
              data-outside={getMonth(d) !== getMonth(today)}
            >
              <span className={styles.dayNumber}>{getDate(d)}</span>
              <span className={styles.dayMarks} aria-hidden="true"></span>
            </button>
          ))}
        </div>
      </div>


      <main className={styles.detail}>
        <div className={styles.detailHeader}>
          <h2 className={styles.detailTitle}>
            11월 25일 (수)
            <span className={styles.detailDday} data-tone="past">D+5</span>
          </h2>
          <button className={styles.addButton} type="button" aria-label="11월 25일에 일정 등록">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
        {/* <ItemList></ItemList> */}
      </main>

    </div>
  );
}