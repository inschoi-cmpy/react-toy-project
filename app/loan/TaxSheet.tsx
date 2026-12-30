import { useLayoutEffect, useRef, useState } from 'react';

import styles from './Loan.module.css';
import fieldStyles from '../components/Field/Field.module.css';

import FieldGroup from '../components/Field/Field';
import Button from '../components/Button/Button';

import { addDate, formatDate } from '../util/DateUtil';
import {
  calcTax, DEFAULT_TAX, formatManwon, getExtraText, getLinkedItem,
  syncDueItem, TAX_ITEM_ID, TAX_PAYMENT_DAYS,
} from '../util/LoanUtil';
import { formatExactWon, formatShortWon } from '../util/CostUtil';

import type { LoanPlan, TaxPlan } from '../types/loan';
import type { Item } from '../types/item';

const FIRST_HOME_DEADLINE = '2028-12-31'; //생애최초 감면이 적용되는 마지막 취득일

//만원 단위 계산 결과를 원 단위로 보여준다
const formatCost = (manwon:number) => formatExactWon(manwon * 10000);

type TaxSheetProps = {
  plan: LoanPlan;
  moveInDate: string;
  itemList: Item[];
  onChange: (tax:TaxPlan) => void;
  onSchedule: (items:Item[], message:string) => void;
  onClose: () => void;
};

export default function TaxSheet({plan, moveInDate, itemList, onChange, onSchedule, onClose}:TaxSheetProps) {
  //열린 창이 화면의 알림을 가리므로 안에도 보여준다
  const [message, setMessage] = useState('');
  const ref = useRef<HTMLDialogElement>(null);

  //화면에 나타나면 바로 연다
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const tax = plan.tax ?? DEFAULT_TAX;
  const price = Number(plan.setup.price);
  const extra = getExtraText(tax);
  const result = calcTax(plan);

  const lines = [
    { label: '취득세', basis: `세율 ${result.rate}%`, value: formatCost(result.acquisition) },
    ...(result.discount ? [{ label: '생애최초 감면', basis: '최대 200만원', value: `− ${formatCost(result.discount)}` }] : []),
    { label: '지방교육세', basis: '취득세의 10%', value: formatCost(result.education) },
    { label: '농어촌특별세', basis: result.farm ? '분양가의 0.2%' : '85㎡ 이하 비과세', value: formatCost(result.farm) },
    { label: '중도금대출 인지세', basis: '내 부담 절반', value: formatCost(result.middleStamp) },
    { label: '잔금대출 인지세', basis: result.balanceStamp ? '내 부담 절반' : '대출 금액에 따라 계산해요', value: formatCost(result.balanceStamp) },
    { label: '등기·법무사 비용', basis: '직접 입력', value: result.extra ? formatCost(result.extra) : '미입력' },
  ];

  const dueDate = moveInDate ? addDate(moveInDate, TAX_PAYMENT_DAYS, 'day') : null;
  const item = getLinkedItem(itemList, TAX_ITEM_ID);
  const isScheduled = item?.dueDate === dueDate;

  const handleSchedule = () => {
    if (!dueDate) return;

    const next = isScheduled ? '이미 추가했어요'
      : `${formatDate(dueDate, 'YYYY.MM.DD')} 취득세 납부기한 일정을 ${item ? '바꿨어요' : '추가했어요'}`;
    setMessage(next);
    onSchedule(isScheduled ? itemList : syncDueItem(itemList, TAX_ITEM_ID, '취득세 납부기한', dueDate), next);
  };

  return (
    <dialog ref={ref} className={styles.sheet} aria-labelledby="tax-title" onCancel={onClose}>
      <div className={styles.form}>
        <div className={styles.sheetHeader}>
          <h2 className={styles.cardTitle} id="tax-title">세금·대출 비용</h2>
          <button className={styles.close} type="button" aria-label="닫기" onClick={onClose}>×</button>
        </div>
        <div className={styles.taxTotal}>
          <strong>{formatShortWon(result.total * 10000)}</strong>
          <span className={styles.help}>{formatCost(result.total)}</span>
          <span className={styles.help}>예상 금액{dueDate && ` · 납부 기한 ${formatDate(dueDate, 'YYYY.MM.DD')}`}</span>
        </div>

        <dl className={styles.flow}>
          {lines.map(({label, basis, value}) => (
            <div key={label}><dt>{label}<small>{basis}</small></dt><dd>{value}</dd></div>
          ))}
        </dl>

        <h3 className={styles.sectionTitle}>계산 조건 (1주택 기준)</h3>
        <p className={styles.help}>분양가 {formatManwon(price)} · 대출의 중도금에서 입력한 값이에요.</p>
        <label className={styles.check}>
          <input type="checkbox" checked={tax.isLarge} onChange={(e) => onChange({ ...tax, isLarge: e.target.checked })}/>
          전용면적 85㎡ 초과
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={tax.isFirst} onChange={(e) => onChange({ ...tax, isFirst: e.target.checked })}/>
          생애최초 주택 구입 감면
        </label>
        <p className={styles.help}>
          {price > 120000 ? '12억원을 넘으면 감면 대상이 아니에요.'
            : moveInDate > FIRST_HOME_DEADLINE ? '지금 법으로는 2028년 12월까지 취득해야 해요. 입주일까지 연장될지는 정해지지 않았어요.'
            : '본인과 배우자가 처음 집을 사는 경우에 적용돼요. 2028년 12월까지 취득해야 해요.'}
        </p>
        <FieldGroup forid="tax-extra" label="등기·법무사 비용 (원)">
          <input className={fieldStyles.input} id="tax-extra" type="text" inputMode="numeric"
            value={extra && Number(extra).toLocaleString('ko-KR')}
            onChange={(e) => onChange({ isLarge: tax.isLarge, isFirst: tax.isFirst, extraWon: e.target.value.replace(/\D/g, '').slice(0, 12) })}/>
          <p className={styles.help}>법무사 견적을 받으면 넣어 주세요. 국민주택채권 할인 비용도 여기에 더해요.</p>
        </FieldGroup>

        {dueDate &&
          <Button variant="outline" onClick={handleSchedule}>
            {isScheduled ? '일정에 추가됨' : item ? '납부기한을 입주일에 맞추기' : '취득세 납부기한을 일정에 추가'}
          </Button>
        }
        <p className={styles.help} role="status">{message}</p>
        <p className={styles.help}>2026년 12월 기준의 예상 금액이에요. 납부 전에 위택스나 관할 구청에서 확인하세요.</p>
      </div>
    </dialog>
  );
}
