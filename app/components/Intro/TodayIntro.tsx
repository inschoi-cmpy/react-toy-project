import { RefObject } from 'react';

import styles from './TodayIntro.module.css';

import { useIntroDialog } from './useIntroDialog';

import ScheduleItemList from '../ItemList/ItemList';

import { formatDate, formatDDay } from '../../util/DateUtil';

import type { Item } from '../../types/item';

type TodayIntroProps = {
  today: string;
  moveInDate: string;
  todayItems: Item[];
  nextItem?: Item; //오늘 일정이 없을 때 보여줄 다음 일정
  overdueCount: number;
  cardRef: RefObject<HTMLElement | null>; //홈의 D-day 카드 (이 위치로 줄어든다)
  onFinish: () => void;
};

export default function TodayIntro({today, moveInDate, todayItems, nextItem, overdueCount, cardRef, onFinish}:TodayIntroProps) {
  const { dialogRef, isLeaving, clipPath, leave, handleClose } = useIntroDialog(cardRef, onFinish);

  return (
    <dialog
      ref={dialogRef}
      className={styles.intro}
      style={{ clipPath }}
      tabIndex={-1}
      data-leaving={isLeaving}
      data-shrinking={!!clipPath}
      aria-labelledby="intro-title"
      onCancel={(e) => { e.preventDefault(); leave(); }}
      onClose={handleClose}
    >
      <div className={styles.introBody}>
        <p className={styles.introDate}>{formatDate(today, 'M월 D일 dddd')}</p>
        <h2 className={styles.introTitle} id="intro-title">
          {todayItems.length > 0 ? <>오늘 챙길 일<br/>{todayItems.length}개</> : <>오늘은 챙길 일이<br/>없어요</>}
        </h2>

        <div className={styles.introContent}>
          { todayItems.length > 0 &&
          <ScheduleItemList items={todayItems} today={today} readOnly/>
          }
          { todayItems.length < 1 && nextItem &&
          <>
          <p className={styles.introLabel}>다음 일정</p>
          <ScheduleItemList items={[nextItem]} today={today} readOnly/>
          </>
          }
          { overdueCount > 0 &&
          <p className={styles.introOverdue}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            지난 할일 {overdueCount}개{todayItems.length > 0 ? '도' : '가'} 남아 있어요
          </p>
          }
        </div>

        { moveInDate &&
        <p className={styles.introDday}>
          <span className={styles.introDdayLabel}>입주일까지</span>
          <strong className={styles.introDdayValue}>{formatDDay(moveInDate, today)}</strong>
        </p>
        }
        <button className={styles.introButton} type="button" disabled={isLeaving} onClick={leave}>홈으로</button>
      </div>
    </dialog>
  );
}
