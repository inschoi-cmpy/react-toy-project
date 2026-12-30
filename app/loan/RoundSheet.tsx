import { SubmitEvent, useLayoutEffect, useRef, useState } from 'react';

import styles from './Loan.module.css';
import fieldStyles from '../components/Field/Field.module.css';

import FieldGroup from '../components/Field/Field';
import Button from '../components/Button/Button';

import { isValidRate, MAX_RATE } from '../util/LoanUtil';
import { isValidDate } from '../util/DateUtil';

import type { LoanRound } from '../types/loan';

type RoundSheetProps = {
  name: string;
  round: LoanRound;
  baseRate: string;
  onSave: (round:LoanRound) => void;
  onClose: () => void;
};

export default function RoundSheet({name, round, baseRate, onSave, onClose}:RoundSheetProps) {
  const [amount, setAmount] = useState(String(round.amount));
  const [date, setDate] = useState(round.date);
  const [rate, setRate] = useState(round.rate);
  const [error, setError] = useState('');
  const ref = useRef<HTMLDialogElement>(null);

  //화면에 나타나면 바로 연다
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleSubmit = (e:SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!(Number(amount) > 0)) return setError('대출 금액을 입력해 주세요.');
    if (!isValidDate(date)) return setError('실행일을 선택해 주세요.');
    if (rate.trim() && !isValidRate(rate)) return setError(`금리는 0~${MAX_RATE} 사이의 숫자로 입력해 주세요.`);

    onSave({ amount: Math.round(Number(amount)), date, rate: rate.trim() });
  };

  return (
    //Esc로 닫아도 화면에서 지워지도록 onCancel을 처리한다
    <dialog ref={ref} className={styles.sheet} aria-labelledby="round-title" onCancel={onClose}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <h2 className={styles.cardTitle} id="round-title">{name} 수정</h2>
        <FieldGroup forid="roundAmount" label="대출 금액 (만원)">
          <input className={fieldStyles.input} id="roundAmount" type="text" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)}/>
        </FieldGroup>
        <FieldGroup forid="roundDate" label="실행일">
          <input className={fieldStyles.input} id="roundDate" type="date" value={date} onChange={(e) => setDate(e.target.value)}/>
        </FieldGroup>
        <FieldGroup forid="roundRate" label="금리 (연 %)">
          <input className={fieldStyles.input} id="roundRate" type="text" inputMode="decimal" placeholder={`기본 ${baseRate}`} value={rate} onChange={(e) => setRate(e.target.value)}/>
          <p className={styles.help}>비워 두면 기본 금리를 적용해요.</p>
        </FieldGroup>
        {error && <p className={fieldStyles.fieldError} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>취소</Button>
          <Button type="submit">저장</Button>
        </div>
      </form>
    </dialog>
  );
}
