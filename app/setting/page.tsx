'use client';

import { ChangeEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';

import listStyles from '../components/ItemList/ItemList.module.css';
import styles from './Setting.module.css';

import InstallGuide from './InstallGuide';
import BottomNav from '../components/BottomNav/BottomNav';
import ConfirmModal from '../components/Modal/Modal';
import Button from '../components/Button/Button';
import MoveInDateModal from '../components/Home/MoveInDateModal';

import { useItemList, useLocalStorage, useToday } from '../util/useLocalStorage';
import { saveJsonToLocalStorage } from '../util/LocalStorageUtil';
import { BackupData, createBackup, downloadBackup, parseBackup, restoreBackup } from '../util/BackupUtil';
import { formatDate, getDateDiff } from '../util/DateUtil';

import {
  TODO_LIST_STORAGE_KEY,
  MOVE_IN_DATE_STORAGE_KEY,
  LAST_BACKUP_DATE_STORAGE_KEY,
  PREV_DATA_STORAGE_KEY,
  LOAN_STORAGE_KEY,
  COST_STORAGE_KEY,
} from '../constants/storagekey';

const OLD_BACKUP_DAYS = 30; //마지막 백업이 이보다 오래되면 빨간색
const TOAST_MS = 2500;

//파일 선택, 확인 창에서 보여줄 정보
type SelectedFile = {
  name: string;
  data: BackupData;
};

function Icon({d}:{d:string}) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
}

export default function SettingPage() {
  const itemList = useItemList();
  const today = useToday();
  const moveInDate = useLocalStorage(MOVE_IN_DATE_STORAGE_KEY, '');
  const lastBackupDate = useLocalStorage(LAST_BACKUP_DATE_STORAGE_KEY, '');
  const prevData = useLocalStorage<BackupData | null>(PREV_DATA_STORAGE_KEY, null);

  const [selected, setSelected] = useState<SelectedFile | null>(null);
  const [toast, setToast] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);
  const dateModalRef = useRef<HTMLDialogElement>(null);
  const importModalRef = useRef<HTMLDialogElement>(null);
  const undoModalRef = useRef<HTMLDialogElement>(null);
  const deleteModalRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  //다른 화면으로 가도 이 화면은 남아 있으므로, 떠날 때 창과 안내를 닫는다
  useLayoutEffect(() => {
    const modals = [dateModalRef, importModalRef, undoModalRef, deleteModalRef];

    return () => {
      modals.forEach((ref) => ref.current?.close());
      setToast('');
    };
  }, []);

  const backupAge = lastBackupDate ? getDateDiff(today, lastBackupDate) : null;
  const backupText = backupAge === null ? '백업한 적 없어요' : backupAge <= 0 ? '오늘' : `${backupAge}일 전`;
  const backupState = backupAge === null || backupAge > OLD_BACKUP_DAYS ? 'old' : backupAge <= 0 ? 'today' : 'recent';

  const handleSaveDate = (date:string) => {
    const saved = saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, date);
    dateModalRef.current?.close();
    setToast(saved ? '입주일을 바꿨어요' : '저장하지 못했어요');
  };

  const handleExport = () => {
    const day = formatDate(new Date());

    downloadBackup(createBackup(day));
    saveJsonToLocalStorage(LAST_BACKUP_DATE_STORAGE_KEY, day);
    setToast('백업 파일을 내보냈어요');
  };

  const handleFileChange = async (e:ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];

    if (!file) return;
    const data = parseBackup(await file.text().catch(() => ''));
    input.value = ''; //같은 파일을 다시 골라도 change 이벤트가 생기게 한다

    if (!data) {
      setToast('이 앱의 백업 파일이 아니에요');
      return;
    }
    setSelected({name: file.name, data});
    importModalRef.current?.showModal();
  };

  const handleImport = () => {
    importModalRef.current?.close();
    if (!selected) return;

    //되돌릴 데이터를 먼저 남기고, 실패하면 덮어쓰지 않는다
    const saved = saveJsonToLocalStorage(PREV_DATA_STORAGE_KEY, createBackup(formatDate(new Date())))
      && restoreBackup(selected.data);

    setToast(saved ? `일정 ${selected.data.items.length}개를 가져왔어요` : '가져오지 못했어요');
  };

  const handleUndo = () => {
    undoModalRef.current?.close();
    if (!prevData) return;

    const restored = restoreBackup(prevData);
    if (restored) saveJsonToLocalStorage(PREV_DATA_STORAGE_KEY, null);
    setToast(restored ? '이전 데이터로 되돌렸어요' : '되돌리지 못했어요');
  };

  const handleDelete = () => {
    deleteModalRef.current?.close();

    const deleted = [
      saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, []),
      saveJsonToLocalStorage(MOVE_IN_DATE_STORAGE_KEY, ''),
      saveJsonToLocalStorage(PREV_DATA_STORAGE_KEY, null),
      saveJsonToLocalStorage(LOAN_STORAGE_KEY, null),
      saveJsonToLocalStorage(COST_STORAGE_KEY, null),
    ].every(Boolean);

    setToast(deleted ? '모든 데이터를 삭제했어요' : '삭제하지 못했어요');
  };

  return (
    <>
    <div className={listStyles.listScreen}>
      <header className={listStyles.listHeader}>
        <h1 className={listStyles.listTitle}>설정</h1>
      </header>
      { today &&
      <main className={listStyles.listBody}>
        <section className={styles.group}>
          <h2 className={styles.groupTitle}>입주 정보</h2>
          <div className={styles.card}>
            <button className={styles.row} type="button" aria-haspopup="dialog" onClick={() => dateModalRef.current?.showModal()}>
              <Icon d="M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4"/>
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>입주일</span>
                <span className={styles.rowSub}>{formatDate(moveInDate, 'YYYY.MM.DD (dd)', '입력해 주세요')}</span>
              </span>
              <Icon d="M9 6l6 6-6 6"/>
            </button>
          </div>
        </section>

        <section className={styles.group}>
          <h2 className={styles.groupTitle}>데이터 백업</h2>
          <div className={`${styles.card} ${styles.backup}`}>
            <p className={styles.backupDate}>
              마지막 백업 <strong data-state={backupState}>{backupText}</strong>
            </p>
            <p className={styles.description}>일정은 이 기기의 브라우저에만 저장돼요. 파일로 내보내 두면 지워져도 되살릴 수 있어요.</p>
            <div className={styles.backupActions}>
              <Button size="small" onClick={handleExport}>내보내기</Button>
              <Button size="small" variant="outline" onClick={() => fileRef.current?.click()}>가져오기</Button>
              <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={handleFileChange}/>
            </div>
          </div>
        </section>

        <section className={styles.group}>
          <h2 className={styles.groupTitle}>데이터 관리</h2>
          <div className={styles.card}>
            { prevData &&
            <button className={styles.row} type="button" aria-haspopup="dialog" onClick={() => undoModalRef.current?.showModal()}>
              <Icon d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3"/>
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>가져오기 되돌리기</span>
                <span className={styles.rowSub}>덮어쓰기 전 데이터로 복원해요</span>
              </span>
              <Icon d="M9 6l6 6-6 6"/>
            </button>
            }
            <button className={`${styles.row} ${styles.rowDanger}`} type="button" aria-haspopup="dialog" onClick={() => deleteModalRef.current?.showModal()}>
              <Icon d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>전체 삭제</span>
                <span className={styles.rowSub}>입주일, 일정 {itemList.length}개, 대출·비용 정보를 모두 지워요</span>
              </span>
              <Icon d="M9 6l6 6-6 6"/>
            </button>
          </div>
        </section>

        <InstallGuide />
      </main>
      }
    </div>

    <MoveInDateModal key={moveInDate} ref={dateModalRef} value={moveInDate} onSave={handleSaveDate} onCancel={() => dateModalRef.current?.close()}/>

    <ConfirmModal ref={importModalRef} title="백업 파일 가져오기"
      description={selected ? `${selected.name} (${formatDate(selected.data.exportedAt, 'YYYY.MM.DD')} 백업, 일정 ${selected.data.items.length}개)\n지금 있는 일정 ${itemList.length}개를 이 파일 내용으로 덮어써요. 덮어쓰기 전 데이터는 되돌릴 수 있게 보관해요.` : ''}>
      <Button size="small" variant="outline" onClick={() => importModalRef.current?.close()}>취소</Button>
      <Button size="small" onClick={handleImport}>덮어쓰기</Button>
    </ConfirmModal>

    <ConfirmModal ref={undoModalRef} title="가져오기 되돌리기"
      description="가져오기 전 데이터로 복원해요. 가져온 뒤에 추가하거나 바꾼 내용은 사라져요.">
      <Button size="small" variant="outline" onClick={() => undoModalRef.current?.close()}>취소</Button>
      <Button size="small" onClick={handleUndo}>되돌리기</Button>
    </ConfirmModal>

    <ConfirmModal ref={deleteModalRef} title="전체 삭제"
      description={`입주일, 일정 ${itemList.length}개, 대출·비용 정보를 모두 삭제해요. 백업 파일이 없으면 되살릴 수 없어요.`}>
      <Button size="small" variant="outline" onClick={() => deleteModalRef.current?.close()}>취소</Button>
      <Button size="small" variant="danger" onClick={handleDelete}>삭제</Button>
    </ConfirmModal>

    <div className={styles.toast} role="status">{toast && <p>{toast}</p>}</div>
    <BottomNav />
    </>
  );
}
