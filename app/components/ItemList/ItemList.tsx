'use client';

import { ReactNode } from 'react';
import Link from 'next/link';

import styles from './ItemList.module.css';
import formStyles from './../ItemForm/ItemForm.module.css';

import { formatWithDayjs, formatDDay } from '../../util/DateUtil';

import { CATEGORY, CategoryKey } from '../../constants/category';
import { SectionKey } from '../../constants/section';

import type { Item } from '../../types/item';

type ItemsProps = {
  items: Item[];
  section: SectionKey;
  today: string;
  onCheckedComplete: (id:string) => void;
};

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

export default function ItemList({ items, section, today, onCheckedComplete }:ItemsProps) {

  return (
    <ul className={styles.list}>
      { items.map((item:Item) => (
      <li key={item.id} className={styles.listItem} data-status={getDataStatus(section, item, today)}>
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
            onChange={() => onCheckedComplete(item.id)}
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
  );
}
