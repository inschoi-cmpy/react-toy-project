import { Ref, useState } from 'react';
import styles from './CalendarPicker.module.css';

import { formatDate, getMonth } from '../../util/DateUtil';

import IconButton from '../../components/Button/IconButton';

type CalendarProps = {
  ref: Ref<HTMLDialogElement>;
  today: string;
  baseDate: string;
  onApply: (date:string) => void;
  onClose: () => void;
};

export default function CalendarPicker({ref, today, baseDate, onApply, onClose}:CalendarProps) {
  const MAX_YEAR = 4;
  const thisYear = Number(formatDate(today, 'YYYY'));
  const baseYear = Number(formatDate(baseDate, 'YYYY'));
  const baseMonth = getMonth(baseDate);
  const yearList = Array.from({ length : MAX_YEAR }, (_, i) => thisYear + i);
  const monthList = Array.from({ length : 12 }, (_, i) => i+1);

  console.log(thisYear);
  console.log(baseYear);
  console.log(baseMonth);
  console.log(yearList);
  console.log(monthList);

  const [selectedYear, setSelectedYear] = useState(baseYear);
  const [selectedMonth, setSelectedMonth] = useState(baseMonth);

  const handleApply = (month:number) => {
    setSelectedMonth(month);

    const date = `${selectedYear}-${(month < 10 ? '0'+month : month)}-01`;

    onApply(date);
  };

  return (
      <dialog ref={ref} className={styles.picker} aria-labelledby="picker-title">
        <div className={styles.pickerHeader}>
          <h2 className={styles.pickerTitle} id="picker-title">연·월 선택</h2>
          <IconButton onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </IconButton>
        </div>
        <div className={styles.yearTabs} role="group" aria-label="연도">
          {
            yearList.map((item) => (
              <button
                key={`${item}년`}
                className={styles.yearTab}
                type="button"
                aria-pressed={item === selectedYear}
                onClick={() => setSelectedYear(item)}>
              {item}
              </button>
            ))
          }
        </div>
        <div className={styles.monthGrid} role="group" aria-label="월">
          {
            monthList.map((item) => (
              <button
                key={`${item}월`}
                className={styles.monthOption}
                type="button"
                aria-pressed={item === selectedMonth}
                onClick={() => handleApply(item)}>
              {item}월
              </button>
            ))
          }
        </div>
      </dialog>
  );
}
