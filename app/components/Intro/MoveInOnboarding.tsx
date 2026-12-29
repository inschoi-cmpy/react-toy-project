import { RefObject, useEffect, useRef, useState } from 'react';

import introStyles from './TodayIntro.module.css';
import styles from './MoveInOnboarding.module.css';

import { useIntroDialog } from './useIntroDialog';

import { formatDate, getDate, getDateDiff, getDiffDaysFromToday, getLastDay } from '../../util/DateUtil';

const YEAR_COUNT = 6; //올해부터 고를 수 있는 연도 개수
const COUNT_DELAY_MS = 350;
const COUNT_MS = 1000; //D-day 숫자가 올라가는 시간
const MONTHS_LABEL_DAYS = 365; //남은 일수가 이 이상이면 개월 수도 표시
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

type Step = 'year' | 'month' | 'day' | 'done';

const QUESTION = {
  year: { no: 1, title: '몇 년에' },
  month: { no: 2, title: '몇 월에' },
  day: { no: 3, title: '며칠에' }
};

type MoveInOnboardingProps = {
  today: string;
  cardRef: RefObject<HTMLElement | null>; //홈의 D-day 카드 (이 위치로 줄어든다)
  onSave: (date:string) => boolean; //저장에 성공하면 true
  onFinish: () => void;
};

//1 -> '01'
const twoDigits = (value:number) => String(value).padStart(2, '0');

//first부터 count개의 연속된 숫자
const getNumbers = (first:number, count:number) => Array.from({length: count}, (_, i) => first + i);

export default function MoveInOnboarding({today, cardRef, onSave, onFinish}:MoveInOnboardingProps) {
  const { dialogRef, isLeaving, clipPath, leave, handleClose } = useIntroDialog(cardRef, onFinish);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>('year');
  const [year, setYear] = useState(0); //0이면 아직 고르기 전
  const [month, setMonth] = useState(0);
  const [moveInDate, setMoveInDate] = useState('');

  //단계가 바뀌면 누른 버튼이 사라지므로 새 질문으로 포커스를 옮긴다 (화면 낭독기가 질문을 읽어 준다)
  useEffect(() => {
    titleRef.current?.focus();
  }, [step]);

  const thisYear = Number(today.slice(0, 4));
  const yearMonth = `${year}-${twoDigits(month)}`;

  const goToYear = () => {
    setYear(0);
    setMonth(0);
    setStep('year');
  };

  const goToMonth = () => {
    setMonth(0);
    setStep('month');
  };

  const handleYear = (value:number) => {
    setYear(value);
    setStep('month');
  };

  const handleMonth = (value:number) => {
    setMonth(value);
    setStep('day');
  };

  const handleDay = (date:string) => {
    if(!onSave(date)) return;

    setMoveInDate(date);
    setStep('done');
  };

  //Esc, 안드로이드의 뒤로가기: 한 단계씩 돌아간다
  const handleBack = () => {
    if(step === 'day') goToMonth();
    else if(step === 'month') goToYear();
    else leave();
  };

  return (
    <dialog
      ref={dialogRef}
      className={introStyles.intro}
      style={{ clipPath }}
      tabIndex={-1}
      data-leaving={isLeaving}
      data-shrinking={!!clipPath}
      aria-labelledby="onboarding-title"
      onCancel={(e) => { e.preventDefault(); handleBack(); }}
      onClose={handleClose}
    >
      <div className={introStyles.introBody}>
        { step !== 'done' &&
        <>
        <p className={styles.stepNo}>입주일 입력 {QUESTION[step].no} / 3</p>
        <h2 key={step} ref={titleRef} className={styles.question} id="onboarding-title" tabIndex={-1}>{QUESTION[step].title}<br/>입주하나요?</h2>

        <div className={styles.parts}>
          <button className={styles.part} type="button" data-current={step === 'year'} disabled={step === 'year'} aria-label={year ? `${year}년, 연도 다시 고르기` : undefined} onClick={goToYear}>{year ? `${year}년` : '연도'}</button>
          <button className={styles.part} type="button" data-current={step === 'month'} disabled={step !== 'day'} aria-label={month ? `${month}월, 월 다시 고르기` : undefined} onClick={goToMonth}>{month ? `${month}월` : '월'}</button>
          <span className={styles.part} data-current={step === 'day'}>일</span>
        </div>

        <div key={`${step}-options`} className={styles.options}>
          { step === 'year' &&
          <div className={styles.years}>
            { getNumbers(thisYear, YEAR_COUNT).map((value) => (
            <button key={value} className={styles.option} type="button" disabled={isLeaving} onClick={() => handleYear(value)}>{value}년</button>
            )) }
          </div>
          }
          { step === 'month' &&
          <div className={styles.months}>
            { getNumbers(1, 12).map((value) => (
            <button key={value} className={styles.option} type="button" disabled={`${year}-${twoDigits(value)}` < today.slice(0, 7)} onClick={() => handleMonth(value)}>{value}월</button>
            )) }
          </div>
          }
          { step === 'day' &&
          <div className={styles.days}>
            { WEEKDAYS.map((name) => <span key={name} className={styles.weekday} aria-hidden="true">{name}</span>) }
            { getNumbers(1, getDate(getLastDay(`${yearMonth}-01`)) ?? 0).map((value) => {
              const date = `${yearMonth}-${twoDigits(value)}`;

              return (
              <button
                key={date}
                className={styles.option}
                //1일을 요일에 맞는 칸에 두면 나머지는 순서대로 채워진다
                style={value === 1 ? { gridColumnStart: Number(formatDate(date, 'd')) + 1 } : undefined}
                type="button"
                disabled={date < today}
                aria-label={formatDate(date, 'M월 D일 dddd')}
                onClick={() => handleDay(date)}
              >{value}</button>
              );
            }) }
          </div>
          }
        </div>
        <button className={styles.skip} type="button" disabled={isLeaving} onClick={leave}>나중에 입력할게요</button>
        </>
        }

        { step === 'done' &&
        <>
        <HouseIcon/>
        <p className={styles.doneDate}>{formatDate(moveInDate, 'YYYY년 M월 D일 dddd')}</p>
        <h2 ref={titleRef} className={styles.doneTitle} id="onboarding-title" tabIndex={-1}>우리 집까지</h2>
        <CountUpDday days={getDiffDaysFromToday(moveInDate, today) ?? 0}/>
        { (getDiffDaysFromToday(moveInDate, today) ?? 0) >= MONTHS_LABEL_DAYS &&
        <p className={styles.doneMonths}>{getDateDiff(moveInDate, today, 'month')}개월 남음</p>
        }
        <div className={styles.space}></div>
        <button className={introStyles.introButton} type="button" disabled={isLeaving} onClick={leave}>시작하기</button>
        </>
        }
      </div>
    </dialog>
  );
}

//0부터 남은 일수까지 올라가는 D-day
function CountUpDday({days}:{days:number}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let startTime = 0;
    let frame = 0;

    const tick = (now:number) => {
      if(!startTime) startTime = now;

      const elapsed = (now - startTime - COUNT_DELAY_MS) / COUNT_MS;
      const progress = isReduced ? 1 : Math.min(1, Math.max(0, elapsed));

      setCount(Math.round(days * (1 - (1 - progress) ** 3))); //끝으로 갈수록 느려진다
      if(progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [days]);

  //화면 낭독기는 올라가는 중간 숫자 대신 최종 값을 읽는다
  return (
    <p className={styles.doneDday} role="img" aria-label={days === 0 ? 'D-DAY' : `D-${days}`}>{days === 0 ? 'D-DAY' : `D-${count}`}</p>
  );
}

//선으로 그려진 뒤 창문에 불이 켜지는 집
function HouseIcon() {
  return (
    <svg className={styles.house} width="112" height="112" viewBox="0 0 112 112" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect className={styles.houseLight} x="46" y="54" width="20" height="20" rx="2" stroke="none"/>
      <path className={styles.houseLine} pathLength="1" d="M24 46V100H88V46"/>
      <path className={styles.houseLine} pathLength="1" d="M10 56L56 14L102 56"/>
      <path className={styles.houseLine} pathLength="1" strokeWidth="3" d="M46 54H66V74H46ZM56 54V74M46 64H66"/>
    </svg>
  );
}
