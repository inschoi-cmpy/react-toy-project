import { useState } from 'react';
import styles from './Calendar.module.css';
import Link from 'next/link';

type CalendarProps = {
  today: string;
  calendarList: [];
};

export default function Calendar({today:string, calendarList}:CalendarProps) {
  return (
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
          <div className={styles.days}>
            <button className={styles.day} type="button" aria-label="11월 1일" aria-pressed="false">
              <span className={styles.dayNumber}>1</span>
              <span className={styles.dayMarks} aria-hidden="true"></span>
            </button>
          </div>
        </div>
      </div>
  );
}