'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';

import listStyles from '../components/ItemList/ItemList.module.css';
import fieldStyles from '../components/Field/Field.module.css';
import tabStyles from '../components/Tabs/Tabs.module.css';
import styles from './Loan.module.css';
import fabStyles from '../components/Button/Fab.module.css';

import BottomNav from '../components/BottomNav/BottomNav';
import ConfirmModal from '../components/Modal/Modal';
import Button from '../components/Button/Button';
import FieldGroup from '../components/Field/Field';
import LoanSetupForm from './LoanSetupForm';
import RoundSheet from './RoundSheet';
import BalanceTab from './BalanceTab';
import TaxSheet from './TaxSheet';
import CostTab from './CostTab';
import CostDetail from './CostDetail';
import CostSheet, { BudgetSheet } from './CostSheet';

import { useItemList, useLocalStorage, useToday } from '../util/useLocalStorage';
import { saveJsonToLocalStorage } from '../util/LocalStorageUtil';
import { formatDate, getDateDiff } from '../util/DateUtil';
import {
  formatManwon, getMonthlyInterest, getRoundInterest, getRoundRate,
  getCashNeed, isAllScheduled, isLinkedItem, isValidRate, syncAllRounds, syncRound,
} from '../util/LoanUtil';
import { DEFAULT_COST_DATA, getCostItem, getCostRows, getPurchase, syncCostItem, toWonCostData, type CostRow } from '../util/CostUtil';

import { COST_STORAGE_KEY, LOAN_STORAGE_KEY, MOVE_IN_DATE_STORAGE_KEY, TODO_LIST_STORAGE_KEY } from '../constants/storagekey';

import type { InterestType, LoanPlan, LoanRound, LoanSetup } from '../types/loan';
import type { Item } from '../types/item';
import type { Cost, CostData } from '../types/cost';

const TOAST_MS = 2500;
const DEFAULT_RATE = '4.5';

const SECTIONS = [['cost', '비용'], ['loan', '대출']] as const;

const TABS = [['mid', '중도금'], ['rest', '잔금']] as const;

const TYPES: {id: InterestType; label: string; help: string}[] = [
  { id: 'later', label: '후불제', help: '이자를 모아 두었다가 입주할 때 내요. 매달 나가는 돈은 없어요.' },
  { id: 'self', label: '매달 납부', help: '대출이 실행된 회차만큼 매달 이자를 내요.' },
  { id: 'free', label: '무이자', help: '시행사가 이자를 대신 내요. 모집공고문에서 확인하세요.' },
];

export default function LoanPage() {
  const itemList = useItemList();
  const today = useToday();
  const moveInDate = useLocalStorage(MOVE_IN_DATE_STORAGE_KEY, '');
  const plan = useLocalStorage<LoanPlan | null>(LOAN_STORAGE_KEY, null);

  const storedCostData = useLocalStorage(COST_STORAGE_KEY, DEFAULT_COST_DATA);
  const costData = toWonCostData(storedCostData);

  const [section, setSection] = useState<typeof SECTIONS[number][0]>('cost');
  const [costSheet, setCostSheet] = useState<string | null>(null); //'add', 'budget' 또는 수정할 비용의 id
  const [tab, setTab] = useState<typeof TABS[number][0]>('mid');
  const [isResetting, setIsResetting] = useState(false); //"다시 설정" 화면
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [pending, setPending] = useState<{setup:LoanSetup; rounds:LoanRound[]} | null>(null); //확인을 기다리는 새 회차
  const [rateDraft, setRateDraft] = useState<string | null>(null); //기본 금리를 입력하는 중인 값
  const [toast, setToast] = useState('');
  const [isTaxOpen, setIsTaxOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const confirmRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  //다른 화면으로 가도 이 화면은 남아 있으므로, 떠날 때 열어 둔 것을 정리한다
  useLayoutEffect(() => {
    const confirm = confirmRef;

    return () => {
      confirm.current?.close();
      setIsResetting(false);
      setEditIndex(null);
      setCostSheet(null);
      setIsTaxOpen(false);
      setIsDetailOpen(false);
      setSection('cost'); //홈의 "자금 전체 보기"로 들어오면 비용부터 보인다
      setRateDraft(null);
      setToast('');
    };
  }, []);

  const saveCostData = (next:CostData): boolean => {
    const saved = saveJsonToLocalStorage(COST_STORAGE_KEY, next);
    if (!saved) setToast('저장하지 못했어요');
    return saved;
  };

  //일정 저장: 실패하면 안내하고 false
  const saveItems = (items:Item[]): boolean => {
    const saved = saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, items);
    if (!saved) setToast('일정에는 반영하지 못했어요');
    return saved;
  };

  const handleCostSave = (cost:Cost, scheduled:boolean) => {
    const exists = costData.items.some((old) => old.id === cost.id);
    const items = exists ? costData.items.map((old) => old.id === cost.id ? cost : old) : [...costData.items, cost];

    setCostSheet(null);
    if (!saveCostData({ ...costData, items })) return;

    if (!saveItems(syncCostItem(itemList, cost, scheduled))) return;
    setToast(scheduled && cost.date ? '저장하고 일정에도 추가했어요' : '저장했어요');
  };

  const handleCostDelete = (id:string) => {
    setCostSheet(null);
    if (!saveCostData({ ...costData, items: costData.items.filter((cost) => cost.id !== id) })) return;

    const linked = getCostItem(itemList, id);
    if (linked && !saveItems(itemList.filter((item) => item !== linked))) return;
    setToast('삭제했어요');
  };

  const handleCostToggle = (row:CostRow) => {
    if (row.linked) return saveCostData({ ...costData, depositPaid: !row.paid }); //계약금만 직접 표시한다

    if (!saveCostData({ ...costData, items: costData.items.map((cost) => cost.id === row.id ? { ...cost, paid: !row.paid } : cost) })) return;
    //일정에 추가한 비용은 일정의 완료 여부도 함께 바꾼다
    const linked = getCostItem(itemList, row.id);
    if (linked) saveItems(itemList.map((item) => item === linked ? { ...item, completed: !row.paid } : item));
  };

  const savePlan = (next:LoanPlan): boolean => {
    const saved = saveJsonToLocalStorage(LOAN_STORAGE_KEY, next);
    if (!saved) setToast('저장하지 못했어요');
    return saved;
  };

  const saveRounds = (setup:LoanSetup, rounds:LoanRound[]) => {
    const next = { ...plan, setup, rounds, rate: plan?.rate ?? DEFAULT_RATE, interestType: plan?.interestType ?? 'later' };

    if (!savePlan(next)) return;
    //일정에 추가해 둔 회차가 있으면 새 회차에 맞춘다
    if (itemList.some(isLinkedItem)) saveItems(syncAllRounds(itemList, rounds));
    setIsResetting(false);
  };

  const handleCreate = (setup:LoanSetup, rounds:LoanRound[]) => {
    if (!plan) return saveRounds(setup, rounds);

    setPending({setup, rounds});
    confirmRef.current?.showModal();
  };

  const handleConfirm = () => {
    confirmRef.current?.close();
    if (pending) saveRounds(pending.setup, pending.rounds);
  };

  const handleRateChange = (value:string) => {
    setRateDraft(value);
    //올바른 숫자일 때만 저장한다
    if (plan && isValidRate(value)) savePlan({ ...plan, rate: value.trim() });
  };

  const handleRoundSave = (index:number, round:LoanRound) => {
    setEditIndex(null);
    if (!plan || !savePlan({ ...plan, rounds: plan.rounds.map((old, i) => i === index ? round : old) })) return;

    if (saveItems(syncRound(itemList, round, index))) setToast('저장했어요');
  };

  const handleLinkedSchedule = (items:Item[], message:string) => {
    const saved = saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, items);
    setToast(saved ? message : '저장하지 못했어요');
  };

  const handleAddSchedule = () => {
    if (!plan) return;

    const saved = saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, syncAllRounds(itemList, plan.rounds));
    setToast(saved ? `대출 일정 ${plan.rounds.length}개를 추가했어요` : '저장하지 못했어요');
  };

  const renderSummary = (plan:LoanPlan) => {
    const total = plan.rounds.reduce((sum, round) => sum + getRoundInterest(plan, round, moveInDate), 0);
    const principal = plan.rounds.reduce((sum, round) => sum + round.amount, 0);
    const doneCount = plan.rounds.filter((round) => round.date <= today).length;
    const nextDate = plan.rounds.map((round) => round.date).filter((date) => date > today).sort()[0];
    const isFree = plan.interestType === 'free';
    const isScheduled = isAllScheduled(itemList, plan.rounds);
    const label = plan.interestType === 'later' ? '입주 때 한 번에 낼 이자 (예상)' : isFree ? '내가 낼 중도금 이자' : '입주까지 낼 이자 합계 (예상)';

    return (
      <>
        <section className={styles.summary}>
          <span>{label}</span>
          <strong>{isFree ? '0원' : moveInDate ? formatManwon(total) : '-'}</strong>
          {!moveInDate
            ? <span><Link href="/setting">설정에서 입주일을 입력</Link>하면 계산해요</span>
            : <span>{isFree ? `시행사가 부담해요 (약 ${formatManwon(total)})` : `입주일 ${formatDate(moveInDate, 'YYYY.MM.DD')} 기준`}</span>}
        </section>

        <dl className={styles.stats}>
          <div><dt>중도금 대출액</dt><dd>{formatManwon(principal)}</dd></div>
          <div><dt>지금 월 이자</dt><dd>{plan.interestType === 'self' ? formatManwon(getMonthlyInterest(plan, today)) : '0원'}</dd></div>
        </dl>

        <section className={styles.card}>
          <FieldGroup forid="baseRate" label="기본 금리 (연 %)">
            <input className={fieldStyles.input} id="baseRate" type="text" inputMode="decimal"
              value={rateDraft ?? plan.rate}
              aria-invalid={rateDraft !== null && !isValidRate(rateDraft)}
              onChange={(e) => handleRateChange(e.target.value)}
              onBlur={() => setRateDraft(null)}/>
          </FieldGroup>
          <p className={styles.help}>회차별 금리는 회차를 눌러 바꿀 수 있어요.</p>
          <span className={styles.label} id="interest-type">이자 방식</span>
          <div className={tabStyles.segmented} role="group" aria-labelledby="interest-type">
            {TYPES.map(({id, label}) => (
              <button key={id} type="button" aria-pressed={plan.interestType === id} onClick={() => savePlan({ ...plan, interestType: id })}>{label}</button>
            ))}
          </div>
          <p className={styles.help}>{TYPES.find((type) => type.id === plan.interestType)?.help}</p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>회차별 실행 ({doneCount} / {plan.rounds.length} 실행)</h2>
          <ul className={styles.rounds}>
            {plan.rounds.map((round, i) => {
              const isNext = round.date === nextDate;
              const badge = round.date <= today ? '실행됨' : isNext ? `D-${getDateDiff(round.date, today)}` : '예정';
              const rate = `${round.rate ? '개별 ' : ''}${getRoundRate(plan, round)}%`;
              const interest = moveInDate ? formatManwon(getRoundInterest(plan, round, moveInDate)) : '-';

              return (
                <li key={i}>
                  <button className={styles.round} type="button" aria-haspopup="dialog" onClick={() => setEditIndex(i)}>
                    <span className={styles.roundText}>
                      {i + 1}회차 · {formatManwon(round.amount)}
                      <small>{formatDate(round.date, 'YYYY.MM.DD')} · {rate} · 이자 {interest}</small>
                    </span>
                    <span className={styles.badge} data-next={isNext}>{badge}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Button variant="outline" onClick={isScheduled ? () => setToast('이미 추가했어요') : handleAddSchedule}>
            {isScheduled ? '일정에 추가됨' : '실행일을 일정에 추가'}
          </Button>
          <p className={styles.help}>예상 금액이에요. 실제 이자는 은행의 계산 방식과 금리 변동에 따라 달라져요.</p>
        </section>
      </>
    );
  };

  const isSetup = !plan || isResetting;
  const isCost = section === 'cost';
  //일정에서 완료를 바꿨을 수 있으므로, 수정 창에는 화면에 보이는 납부 상태를 넘긴다
  const editingCost = costData.items.find((cost) => cost.id === costSheet);
  const costRows = getCostRows(costData, plan, itemList, moveInDate);
  const purchase = getPurchase(plan, costData, costRows, moveInDate);
  const costNotice = !plan ? '대출 탭에서 중도금을 설정하면 계약금, 잔금, 세금도 함께 보여줘요.'
    : !costRows.some((row) => row.id === 'balance') && getCashNeed(plan, moveInDate).need === null
      ? '입주일과 잔금 조건을 입력하면 잔금일 자기자금도 더해요.'
      : '"대출에서 가져옴" 항목은 대출 탭의 값으로 계산해요. 중도금은 대출로 내므로 따로 더하지 않아요.';

  return (
    <>
    <div className={listStyles.listScreen}>
      <div className={listStyles.stickyTop}>
      <header className={listStyles.listHeader}>
        <h1 className={listStyles.listTitle}>자금</h1>
        {isCost &&
          <button className={styles.reset} type="button" aria-haspopup="dialog" onClick={() => setCostSheet('budget')}>예산 설정</button>
        }
        {!isCost && tab === 'mid' && !isSetup &&
          <button className={styles.reset} type="button" onClick={() => setIsResetting(true)}>다시 설정</button>
        }
      </header>
      <div className={listStyles.tabBar}>
        <div className={tabStyles.segmented} role="group" aria-label="자금 종류">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>
          ))}
        </div>
        {!isCost &&
          <div className={styles.chips} role="group" aria-label="대출 종류">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
        }
      </div>
      </div>
      { today &&
      <main className={listStyles.listBody}>
        {isCost ? (
          <CostTab rows={costRows} purchase={purchase} budget={costData.budget} notice={costNotice} onToggle={handleCostToggle} onEdit={setCostSheet} onOpenTax={() => setIsTaxOpen(true)} onOpenDetail={() => setIsDetailOpen(true)}/>
        ) : tab !== 'mid' ? (
          !plan ? (
            <section className={`${styles.card} ${styles.later}`}>
              <strong>중도금을 먼저 설정해 주세요</strong>
              <p className={styles.help}>분양가와 중도금을 알아야 필요한 금액을 계산할 수 있어요.</p>
              <Button variant="outline" onClick={() => setTab('mid')}>중도금 설정하기</Button>
            </section>
          ) : (
            <BalanceTab plan={plan} moveInDate={moveInDate} itemList={itemList}
              onChange={(balance) => savePlan({ ...plan, balance })} onSchedule={handleLinkedSchedule}/>
          )
        ) : isSetup ? (
          <LoanSetupForm value={plan?.setup} onCreate={handleCreate} onCancel={plan ? () => setIsResetting(false) : undefined}/>
        ) : renderSummary(plan)}
      </main>
      }
    </div>

    {plan && editIndex !== null && plan.rounds[editIndex] &&
      <RoundSheet name={`${editIndex + 1}회차`} round={plan.rounds[editIndex]} baseRate={plan.rate}
        onSave={(round) => handleRoundSave(editIndex, round)} onClose={() => setEditIndex(null)}/>
    }

    {isCost && today &&
      <button className={`${fabStyles.fab} ${styles.addButton}`} type="button" aria-label="비용 추가" aria-haspopup="dialog" onClick={() => setCostSheet('add')}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
      </button>
    }
    {isDetailOpen &&
      <CostDetail purchase={purchase} budget={costData.budget} onClose={() => setIsDetailOpen(false)}/>
    }
    {isTaxOpen && plan &&
      <TaxSheet plan={plan} moveInDate={moveInDate} itemList={itemList}
        onChange={(tax) => savePlan({ ...plan, tax })} onSchedule={handleLinkedSchedule} onClose={() => setIsTaxOpen(false)}/>
    }
    {(costSheet === 'add' || editingCost) &&
      <CostSheet key={costSheet} cost={editingCost && { ...editingCost, paid: costRows.find((row) => row.id === editingCost.id)?.paid ?? editingCost.paid }}
        scheduled={!!editingCost && !!getCostItem(itemList, editingCost.id)}
        onSave={handleCostSave} onDelete={() => editingCost && handleCostDelete(editingCost.id)} onClose={() => setCostSheet(null)}/>
    }
    {costSheet === 'budget' &&
      <BudgetSheet budget={costData.budget}
        onSave={(budget) => { setCostSheet(null); if (saveCostData({ ...costData, budget })) setToast('예산을 저장했어요'); }}
        onClose={() => setCostSheet(null)}/>
    }

    <ConfirmModal ref={confirmRef} title="회차를 다시 만들까요?"
      description="회차별로 수정한 금액, 실행일, 금리가 사라져요. 기본 금리와 이자 방식은 그대로예요.">
      <Button size="small" variant="outline" onClick={() => confirmRef.current?.close()}>취소</Button>
      <Button size="small" onClick={handleConfirm}>다시 만들기</Button>
    </ConfirmModal>

    <div className={styles.toast} role="status">{toast && <p>{toast}</p>}</div>
    <BottomNav />
    </>
  );
}
