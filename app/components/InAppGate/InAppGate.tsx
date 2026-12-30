'use client';

import { ReactNode, useRef, useState, useSyncExternalStore } from 'react';

import styles from './InAppGate.module.css';

import ConfirmModal from '../Modal/Modal';
import Button from '../Button/Button';

import { getExternalBrowser, isInAppBrowser } from '../../util/BrowserUtil';
import { useItemList, useLocalStorage } from '../../util/useLocalStorage';
import { MOVE_IN_DATE_STORAGE_KEY } from '../../constants/storagekey';

//브라우저 종류는 화면이 열려 있는 동안 바뀌지 않아 구독할 것이 없다
const subscribe = () => () => {};

function InAppGuide({canSkip, onSkip}:{canSkip:boolean; onSkip:() => void}) {
  const modalRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('');

  //데이터 없이 첫 화면 주소만 넘긴다
  const url = new URL('/', window.location.origin);
  const {name, openUrl} = getExternalBrowser(url);

  const handleMove = () => {
    modalRef.current?.close();
    window.location.href = openUrl;
  };

  const handleCopy = async () => {
    try{
      await navigator.clipboard.writeText(url.href);
      setMessage(`주소를 복사했어요. ${name} 주소창에 붙여넣어 주세요.`);
    }catch(e){
      console.error(e);
      setMessage('복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요.');
    }
  };

  return (
    <main className={styles.guide}>
      <h1 className={styles.title}>{name}에서 열어 주세요</h1>
      <p className={styles.description}>지금 보는 앱 안의 화면에서는 백업 파일을 내려받을 수 없고, 여기서 입력한 일정은 {name}에서 보이지 않아요.</p>

      <div className={styles.actions}>
        <Button onClick={() => modalRef.current?.showModal()}>{name}에서 열기</Button>
        <Button variant="outline" onClick={handleCopy}>주소 복사</Button>
      </div>
      <p className={styles.address}>{url.href}</p>
      <p className={styles.description} role="status">{message}</p>

      { canSkip &&
      <div className={styles.skip}>
        <p className={styles.description}>이 앱에 이미 입력한 내용은 {name} 브라우저에 자동으로 옮겨지지 않아요.</p>
        <button className={styles.skipButton} type="button" onClick={onSkip}>여기서 계속 보기</button>
      </div>
      }

      <ConfirmModal ref={modalRef} title="브라우저 이동" description={`${name} 브라우저로 이동할까요?`}>
        <Button size="small" variant="outline" onClick={() => modalRef.current?.close()}>취소</Button>
        <Button size="small" onClick={handleMove}>이동</Button>
      </ConfirmModal>
    </main>
  );
}

/**
 * 앱 안의 브라우저로 들어오면 화면 대신 크롬/사파리 안내를 보여준다
 */
export default function InAppGate({children}:{children:ReactNode}) {
  const isInApp = useSyncExternalStore(subscribe, isInAppBrowser, () => false);
  const itemList = useItemList();
  const moveInDate = useLocalStorage(MOVE_IN_DATE_STORAGE_KEY, '');
  const [isSkipped, setIsSkipped] = useState(false);

  if (!isInApp || isSkipped) return children;

  //이미 저장한 데이터가 있으면 볼 수 있게 남겨 둔다
  return <InAppGuide canSkip={itemList.length > 0 || !!moveInDate} onSkip={() => setIsSkipped(true)}/>;
}
