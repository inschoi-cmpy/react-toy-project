import Link from 'next/link';

import styles from './Loan.module.css';
import fieldStyles from '../components/Field/Field.module.css';
import tabStyles from '../components/Tabs/Tabs.module.css';

import FieldGroup from '../components/Field/Field';
import Button from '../components/Button/Button';

import { formatDate } from '../util/DateUtil';
import {
  BALANCE_ITEM_ID, calcRepayment, DEFAULT_BALANCE, formatManwon, getCashNeed, getLinkedItem,
  getDepositText, isValidAmount, isValidDeposit, isValidRate, isValidYears, syncDueItem,
} from '../util/LoanUtil';

import type { BalanceMethod, BalancePlan, LoanPlan } from '../types/loan';
import type { Item } from '../types/item';

const METHODS: {id: BalanceMethod; label: string; help: string}[] = [
  { id: 'equal', label: '원리금균등', help: '매달 같은 금액을 내요. 계획 세우기가 쉬워요.' },
  { id: 'principal', label: '원금균등', help: '처음에 많이 내고 점점 줄어요. 총 이자가 가장 적어요.' },
  { id: 'bullet', label: '만기일시', help: '매달 이자만 내고 원금은 마지막에 갚아요. 총 이자가 가장 많아요.' },
];

const FIELDS: {name: Exclude<keyof BalancePlan, 'method'>; label: string; isValid: (value:string) => boolean}[] = [
  { name: 'depositAmount', label: '계약금 (만원)', isValid: isValidDeposit },
  { name: 'amount', label: '대출 금액 (만원)', isValid: isValidAmount },
  { name: 'rate', label: '금리 (연 %)', isValid: isValidRate },
  { name: 'years', label: '대출 기간 (년)', isValid: isValidYears },
];

type BalanceTabProps = {
  plan: LoanPlan;
  moveInDate: string;
  itemList: Item[];
  onChange: (balance:BalancePlan) => void;
  onSchedule: (items:Item[], message:string) => void;
};

export default function BalanceTab({plan, moveInDate, itemList, onChange, onSchedule}:BalanceTabProps) {
  const balance = plan.balance ?? DEFAULT_BALANCE;

  const isLater = plan.interestType === 'later';
  const { middle, interest, rest, isOver, loan, need } = getCashNeed(plan, moveInDate);

  const canRepay = loan > 0 && isValidRate(balance.rate) && isValidYears(balance.years);
  const repayments = METHODS.map((method) => ({
    ...method,
    ...calcRepayment(loan, Number(balance.rate), Number(balance.years), method.id),
  }));
  const current = repayments.find((method) => method.id === balance.method) ?? repayments[0];
  const monthly = canRepay ? `${balance.method === 'principal' ? '첫 달 ' : ''}${formatManwon(current.first)}` : '-';

  const item = getLinkedItem(itemList, BALANCE_ITEM_ID);
  const isScheduled = item?.dueDate === moveInDate;

  const handleSchedule = () => {
    if (!moveInDate) return;
    if (isScheduled) return onSchedule(itemList, '이미 추가했어요');

    onSchedule(syncDueItem(itemList, BALANCE_ITEM_ID, '잔금 납부', moveInDate), `${formatDate(moveInDate, 'YYYY.MM.DD')} 잔금 납부 일정을 ${item ? '바꿨어요' : '추가했어요'}`);
  };

  return (
    <>
      <section className={styles.summary} data-tab="rest">
        <span>{need !== null && need < 0 ? '대출 후 남는 금액' : '입주 때 필요한 자기자금'}</span>
        <strong>{need === null ? '-' : formatManwon(Math.abs(need))}</strong>
        {moveInDate
          ? <span>입주일 {formatDate(moveInDate, 'YYYY.MM.DD')} · 월 상환 {monthly}</span>
          : <span><Link href="/setting">설정에서 입주일을 입력</Link>해 주세요 · 월 상환 {monthly}</span>}
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>입주 날 자금 흐름</h2>
        <dl className={styles.flow}>
          <div><dt>중도금 대출 갚기</dt><dd>{formatManwon(middle)}</dd></div>
          <div><dt>잔금 (분양가 − 계약금 − 중도금)</dt><dd>{rest === null ? '-' : formatManwon(rest)}</dd></div>
          {isLater && <div><dt>중도금 후불이자</dt><dd>{interest === null ? '-' : formatManwon(interest)}</dd></div>}
          <div><dt>잔금대출로 받는 돈</dt><dd>− {formatManwon(loan)}</dd></div>
        </dl>
        {isOver && <p className={styles.error} role="alert">계약금과 중도금의 합이 분양가보다 커요. 계약금을 확인해 주세요.</p>}
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>잔금대출 조건</h2>
        {FIELDS.map(({name, label, isValid}) => {
          const value = name === 'depositAmount' ? getDepositText(plan) : balance[name] ?? '';

          return (
          <FieldGroup key={name} forid={`balance-${name}`} label={label}>
            <input className={fieldStyles.input} id={`balance-${name}`} type="text" inputMode="decimal"
              value={value}
              aria-invalid={value !== '' && !isValid(value)}
              onChange={(e) => onChange({ ...balance, [name]: e.target.value })}/>
          </FieldGroup>
          );
        })}
        <span className={styles.label} id="repay-method">상환 방식</span>
        <div className={tabStyles.segmented} role="group" aria-labelledby="repay-method">
          {METHODS.map(({id, label}) => (
            <button key={id} type="button" aria-pressed={balance.method === id} onClick={() => onChange({ ...balance, method: id })}>{label}</button>
          ))}
        </div>
        <p className={styles.help}>{current.help}</p>
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>상환 방식 비교</h2>
        {repayments.map(({id, label, first, total}) => (
          <button key={id} className={styles.compare} type="button" aria-pressed={balance.method === id} onClick={() => onChange({ ...balance, method: id })}>
            <strong>{label}</strong>
            <span><span>첫 달 {canRepay ? formatManwon(first) : '-'}</span><span>총 이자 {canRepay ? formatManwon(total) : '-'}</span></span>
          </button>
        ))}
      </section>

      {moveInDate &&
        <Button variant="outline" onClick={handleSchedule}>
          {isScheduled ? '일정에 추가됨' : item ? '일정 날짜를 입주일에 맞추기' : '잔금 납부일을 일정에 추가'}
        </Button>
      }
      <p className={styles.help}>예상 금액이에요. 취득세 등 세금은 빠져 있고, 대출 한도는 입주 때 집값과 소득 심사로 정해지니 은행에서 확인하세요.</p>
    </>
  );
}
