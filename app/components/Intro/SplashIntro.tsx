import { useEffect, useLayoutEffect, useRef } from 'react';

import introStyles from './TodayIntro.module.css';
import styles from './SplashIntro.module.css';

const SPLASH_MS = 2000; //SplashIntro.module.css의 사라지는 시점(1700ms) + 시간(300ms)
const REDUCED_MS = 800; //"동작 줄이기"를 켠 경우: 움직임 없이 잠깐만 보여준다

/**
 * 앱 소개. 끝나면 이어지는 전체 화면과 배경색이 같아서 내용만 바뀐 것처럼 보인다
 */
export default function SplashIntro({onFinish}:{onFinish: () => void}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  //화면이 그려지기 전에 열어서 홈 화면이 먼저 보이지 않게 한다
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(onFinish, isReduced ? REDUCED_MS : SPLASH_MS);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <dialog
      ref={dialogRef}
      className={introStyles.intro}
      aria-label="앱 소개"
      onCancel={(e) => { e.preventDefault(); onFinish(); }}
    >
      {/* 어디를 눌러도 바로 넘어간다 */}
      <button className={styles.splash} type="button" onClick={onFinish}>
        <svg className={styles.icon} width="120" height="120" viewBox="0 0 96 96" aria-hidden="true">
          <path d="M10 46L48 14L86 46H76V82H20V46Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
          <rect className={styles.window} x="39" y="50" width="18" height="18" rx="3"/>
        </svg>
        <span className={styles.name}>우리 집 입주</span>
        <span className={styles.copy}>입주까지, 놓치지 않게</span>
        <span className={styles.hint}>화면을 누르면 바로 넘어가요</span>
      </button>
    </dialog>
  );
}
