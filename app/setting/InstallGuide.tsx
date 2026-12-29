import { useSyncExternalStore } from 'react';

import styles from './Setting.module.css';

const STANDALONE = '(display-mode: standalone)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(STANDALONE);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

//홈 화면의 아이콘으로 실행했는지 여부 (navigator.standalone은 아이폰 Safari 전용)
function isStandalone(): boolean {
  return window.matchMedia(STANDALONE).matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export default function InstallGuide() {
  //서버에서는 알 수 없으므로 설치한 것으로 보고 숨긴다
  const isInstalled = useSyncExternalStore(subscribe, isStandalone, () => true);

  if (isInstalled) return null;

  return (
    <section className={styles.group}>
      <h2 className={styles.groupTitle}>홈 화면에 추가</h2>
      <div className={`${styles.card} ${styles.backup}`}>
        <p className={styles.description}>홈 화면에 추가하면 아이콘을 눌러 앱처럼 열 수 있어요.</p>
        <dl className={styles.steps}>
          <dt>아이폰 (Safari)</dt>
          <dd>공유 버튼 → &quot;홈 화면에 추가&quot;</dd>
          <dt>안드로이드 (Chrome)</dt>
          <dd>메뉴(⋮) → &quot;홈 화면에 추가&quot; 또는 &quot;앱 설치&quot;</dd>
        </dl>
        <p className={styles.notice}>아이폰은 추가한 앱의 저장 공간이 Safari와 따로예요. 입력한 일정이 있다면 먼저 내보낸 뒤, 추가한 앱에서 가져와 주세요.</p>
      </div>
    </section>
  );
}
