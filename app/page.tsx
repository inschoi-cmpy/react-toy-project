'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';

import styles from './components/Home/Home.module.css';

import ScheduleItemList from './components/ItemList/ItemList';
import SplashIntro from './components/Intro/SplashIntro';
import TodayIntro from './components/Intro/TodayIntro';
import MoveInOnboarding from './components/Intro/MoveInOnboarding';
import MoveInDateModal from './components/Home/MoveInDateModal';
import FundsLine from './components/Home/FundsLine';
import Button from './components/Button/Button';
import FabButton from './components/Button/FabButton';
import BottomNav from './components/BottomNav/BottomNav';

import { saveJsonToLocalStorage } from './util/LocalStorageUtil';
import { useItemList, useLocalStorage, useToday } from './util/useLocalStorage';
import { getTodayString, getMonth, getDateDiff, getDiffDaysFromToday, formatDate, formatDDay } from './util/DateUtil';
import { getTargetDate, compareItems, isItemInMonth, isOngoing } from './util/ItemUtil';

import { TODO_LIST_STORAGE_KEY, MOVE_IN_DATE_STORAGE_KEY, INTRO_SEEN_DATE_STORAGE_KEY, ONBOARDING_SEEN_STORAGE_KEY } from './constants/storagekey';

const MAX_OVERDUE = 3; //지난 할일 최대 개수 (제목에는 전체 개수 표시)
const MAX_UPCOMING = 5; //다가오는 일정 최대 개수
const MONTHS_LABEL_DAYS = 365; //남은 일수가 이 이상이면 개월 수도 표시

export default function Home() {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null); //modal
  const ddayCardRef = useRef<HTMLElement>(null); //첫 진입 화면이 이 카드로 줄어든다
  const today = useToday(); //빈 값이면 아직 저장된 데이터를 읽기 전
  const itemList = useItemList();
  const moveInDate = useLocalStorage(MOVE_IN_DATE_STORAGE_KEY, '');
  const introSeenDate = useLocalStorage(INTRO_SEEN_DATE_STORAGE_KEY, '');
  const isOnboardingSeen = useLocalStorage(ONBOARDING_SEEN_STORAGE_KEY, false);
  const [isOnboardingDone, setIsOnboardingDone] = useState(false); //입주일을 골라 완료 화면을 보는 중
  const [isReplayOpen, setIsReplayOpen] = useState(false); //D-day 카드를 눌러 다시 보는 중
  const [closedDate, setClosedDate] = useState(''); //전체 화면을 닫은 날짜 (봤다는 기록을 저장하지 못해도 닫히게 한다)
  const [splashDate, setSplashDate] = useState(''); //앱 소개를 보여준 날짜

  //지난 할일, 다가오는 일정 (완료한 할일과 지난 일정은 제외)
  const { overdueItems, activeItems } = useMemo(() => {
    const sorted = [...itemList].sort(compareItems);

    return {
      overdueItems: sorted.filter((item) => item.type === 'task' && !item.completed && !!item.dueDate && item.dueDate < today),
      activeItems: sorted.filter((item) => !(item.type === 'task' && item.completed) && getTargetDate(item, today) >= today)
    };
  }, [itemList, today]);
  const upcomingItems = activeItems.slice(0, MAX_UPCOMING);
  const todayItems = activeItems.filter((item) => isOngoing(item, today) || getTargetDate(item, today) === today);

  //이번 달 요약
  const monthItems = itemList.filter((item) => isItemInMonth(item, today.slice(0,7)));
  const monthTasks = monthItems.filter((item) => item.type === 'task');
  const monthEventCount = monthItems.length - monthTasks.length;
  const monthDoneCount = monthTasks.filter((item) => item.completed).length;

  const isLoaded = today !== '';
  const isFirstRun = !moveInDate && itemList.length < 1;
  const canOpenIntro = isLoaded && closedDate !== today;
  //첫 사용 화면은 저장된 데이터가 없을 때 한 번만
  const isOnboardingOpen = canOpenIntro && !isOnboardingSeen && (isFirstRun || isOnboardingDone);
  //첫 진입 화면은 하루에 한 번, 저장된 데이터가 있을 때만
  const isIntroOpen = canOpenIntro && !isOnboardingOpen && !isFirstRun && introSeenDate !== today;
  //앱 소개는 첫 사용 화면이나 첫 진입 화면이 나오기 전에 먼저 보여준다
  const isSplashOpen = (isOnboardingOpen || isIntroOpen) && splashDate !== today;
  const showMonths = (getDiffDaysFromToday(moveInDate, today) ?? 0) >= MONTHS_LABEL_DAYS;

  const handleSplashFinish = useCallback(() => setSplashDate(getTodayString()), []);

  const handleIntroFinish = useCallback(() => {
    const closed = getTodayString();
    saveJsonToLocalStorage(INTRO_SEEN_DATE_STORAGE_KEY, closed);
    setClosedDate(closed);
    setIsReplayOpen(false);
  }, []);

  //첫 사용 화면을 본 날에는 "오늘 챙길 일"을 또 띄우지 않는다
  const handleOnboardingFinish = useCallback(() => {
    const closed = getTodayString();
    saveJsonToLocalStorage(INTRO_SEEN_DATE_STORAGE_KEY, closed);
    saveJsonToLocalStorage(ONBOARDING_SEEN_STORAGE_KEY, true);
    setClosedDate(closed);
    setIsOnboardingDone(false);
  }, []);

  const saveMoveInDate = (date:string) => {
    if(!saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, date)){
      alert('저장하지 못했어요. 다시 시도해 주세요.');
      return false;
    }
    return true;
  };

  const handleOnboardingSave = (date:string) => {
    const isSaved = saveMoveInDate(date);
    if(isSaved) setIsOnboardingDone(true);

    return isSaved;
  };

  const handleMoveInDateSave = (date:string) => {
    if(saveMoveInDate(date)) modalRef.current?.close();
  };

  const handleCheckedComplete = (id:string) => {
    const changeList = itemList.map((item) => item.id === id ? {...item, completed : !item.completed} : item);
    if(!saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeList)){
      alert('저장하지 못했어요. 다시 시도해 주세요.');
    }
  };

  return (
    <>
    <div className={styles.homeScreen}>
      <header className={styles.homeHeader}>
        <h1 className={styles.homeTitle}>우리 집 입주</h1>
      </header>

      { isLoaded &&
      <main className={styles.homeBody}>
        { !moveInDate &&
        <section className={styles.noticeCard}>
          <h2 className={styles.noticeTitle}>입주 예정일을 알려 주세요</h2>
          <p className={styles.noticeText}>확정 전이면 예상 날짜를 넣고 나중에 바꿀 수 있어요.</p>
          <Button type='button' variant='primary' onClick={() => modalRef.current?.showModal()}>기준일 입력</Button>
        </section>
        }
        { moveInDate &&
        <section ref={ddayCardRef} className={styles.ddayCard} aria-label="입주 D-day">
          <div className={styles.ddayDateRow}>
            <p className={styles.ddayDate}>입주일 · {formatDate(moveInDate, 'YYYY.MM.DD (dd)')}</p>
            <button className={styles.ddayEdit} type="button" aria-label="입주일 변경" aria-haspopup="dialog" onClick={() => modalRef.current?.showModal()}>변경</button>
          </div>
          <p className={styles.ddayValue}>
            <strong className={styles.ddayNumber}>{formatDDay(moveInDate, today)}</strong>
            {showMonths && <span className={styles.ddayMonths}>{getDateDiff(moveInDate, today, 'month')}개월 남음</span>}
          </p>
          <span className={styles.ddayMore} aria-hidden="true">오늘 일정 보기 ›</span>
          {/* 카드 전체를 덮는 버튼. "변경" 버튼은 이보다 위에 있다 */}
          <button className={styles.ddayOpen} type="button" aria-label="오늘 일정 보기" aria-haspopup="dialog" onClick={() => setIsReplayOpen(true)}></button>
          <FundsLine moveInDate={moveInDate}/>
        </section>
        }

        { !isFirstRun &&
        <section className={styles.homeSection}>
          <h2 className={styles.homeSectionTitle}>이번 달 ({getMonth(today)}월)</h2>
          <dl className={styles.summary}>
            <div className={styles.summaryItem}>
              <dt className={styles.summaryLabel}>일정</dt>
              <dd className={styles.summaryValue}>{monthEventCount}건</dd>
            </div>
            <div className={styles.summaryItem}>
              <dt className={styles.summaryLabel}>할일 완료</dt>
              <dd className={styles.summaryValue}>{monthDoneCount} / {monthTasks.length}</dd>
            </div>
          </dl>
        </section>
        }

        { overdueItems.length > 0 &&
        <section className={styles.homeSection}>
          <h2 className={styles.homeSectionTitle} data-tone="overdue">지난 할일 {overdueItems.length}</h2>
          <ScheduleItemList items={overdueItems.slice(0, MAX_OVERDUE)} today={today} onCheckedComplete={handleCheckedComplete}/>
        </section>
        }

        { !isFirstRun &&
        <section className={styles.homeSection}>
          <h2 className={styles.homeSectionTitle}>다가오는 일정</h2>
          { upcomingItems.length > 0 &&
          <ScheduleItemList items={upcomingItems} today={today} onCheckedComplete={handleCheckedComplete}/>
          }
          { upcomingItems.length < 1 &&
          <div className={styles.upcomingEmpty}>
            <p className={styles.upcomingEmptyText}>다가오는 일정이 없어요</p>
            <Button type='button' variant='primary' onClick={() => router.push('/items/new')}>일정 등록</Button>
          </div>
          }
        </section>
        }
      </main>
      }
    </div>
    <MoveInDateModal key={moveInDate} ref={modalRef} value={moveInDate} onSave={handleMoveInDateSave} onCancel={() => modalRef.current?.close()}/>
    { isLoaded && !isFirstRun &&
    <FabButton href="/items/new"/>
    }
    <BottomNav />
    { isSplashOpen &&
    <SplashIntro onFinish={handleSplashFinish}/>
    }
    { isOnboardingOpen && !isSplashOpen &&
    <MoveInOnboarding
      today={today}
      cardRef={ddayCardRef}
      onSave={handleOnboardingSave}
      onFinish={handleOnboardingFinish}/>
    }
    { (isIntroOpen || isReplayOpen) && !isSplashOpen &&
    <TodayIntro
      today={today}
      moveInDate={moveInDate}
      todayItems={todayItems}
      nextItem={activeItems[0]}
      overdueCount={overdueItems.length}
      cardRef={ddayCardRef}
      onFinish={handleIntroFinish}/>
    }
    </>
  );
}
