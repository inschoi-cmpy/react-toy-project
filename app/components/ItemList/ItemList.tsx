'use client';

import { ReactNode } from 'react';
import Link from 'next/link';

import styles from './ItemList.module.css';
import formStyles from './../ItemForm/ItemForm.module.css';

import { formatWithDayjs, formatDDay } from '../../util/DateUtil';
import { getTargetDate, isOngoing } from '../../util/ItemUtil';

import { CATEGORY, CategoryKey } from '../../constants/category';

import type { Item } from '../../types/item';

type ItemsProps = {
  items: Item[];
  today: string;
  onCheckedComplete?: (id:string) => void;
  readOnly?: boolean; //보기 전용 (체크박스와 링크 없음)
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

//list D-day 표기
function getDdayLabel(item:Item, today:string): ReactNode{
  const renderLabel = () => {
    if(isOngoing(item, today)){
      return (
        <span className={styles.itemDday}>
          <span>진행 중</span>
          <span className={styles.itemDdaySub}>종료 {formatDDay(item.endDate, today)}</span>
        </span>
      );
    }
    
    return (
      <span className={styles.itemDday}> 
        <span>{formatDDay(getTargetDate(item, today), today)}</span>
        {getDataStatus(item, today) === 'overdue' && <span className={styles.itemDdaySub}>지남</span>}
      </span>
    )
  };
  return renderLabel();
}

//항목의 날짜와 완료 여부로 상태를 정한다 (어느 목록에 있어도 같은 모양)
function getDataStatus(item:Item, today:string): string {
  const date = getTargetDate(item, today);

  if(item.type === 'task' && item.completed) return 'done';
  if(isOngoing(item, today)) return 'ongoing';
  if(date && date < today) return item.type === 'task' ? 'overdue' : 'done';
  if(date === today) return 'today';

  return 'upcoming';
}

//제목, 카테고리, 날짜, D-day
function getItemContent(item:Item, today:string): ReactNode{
  return (
    <>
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
    </>
  );
}

export default function ItemList({ items, today, onCheckedComplete, readOnly=false }:ItemsProps) {

  return (
    <ul className={styles.list}>
      { items.map((item:Item) => (
      <li key={item.id} className={styles.listItem} data-status={getDataStatus(item, today)}>
        { item.type === 'event' &&
        <span className={styles.itemIcon}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="일정"><path d="M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4"/></svg>
        </span>
        }
        { item.type === 'task' && !readOnly &&
        <label className={styles.itemCheck}>
          <input
            className={styles.itemCheckbox}
            type="checkbox"
            checked={item.completed ?? false}
            onChange={() => onCheckedComplete?.(item.id)}
          />
        </label>
        }
        { item.type === 'task' && readOnly &&
        <span className={styles.itemIcon}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="할일"><path d="M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg>
        </span>
        }
        { readOnly ?
        <span className={styles.itemLink}>{getItemContent(item, today)}</span>
        :
        <Link className={styles.itemLink} href={`/items/${item.id}/edit`}>{getItemContent(item, today)}</Link>
        }
      </li>
      )) }
    </ul>
  );
}