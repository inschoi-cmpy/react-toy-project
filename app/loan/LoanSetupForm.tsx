import { SubmitEvent, useState } from 'react';

import styles from './Loan.module.css';
import fieldStyles from '../components/Field/Field.module.css';

import FieldGroup from '../components/Field/Field';
import Button from '../components/Button/Button';

import { formatManwon, makeRounds, MAX_ROUNDS } from '../util/LoanUtil';
import { formatDate } from '../util/DateUtil';

import type { LoanRound, LoanSetup } from '../types/loan';

const EMPTY_SETUP: LoanSetup = { price: '', ratio: '60', count: '6', first: '', gap: '6' };

const FIELDS: {name: keyof LoanSetup; label: string; type?: string}[] = [
  { name: 'price', label: '분양가 (만원)' },
  { name: 'ratio', label: '중도금 비율 (%)' },
  { name: 'count', label: `회차 수 (최대 ${MAX_ROUNDS})` },
  { name: 'first', label: '1회차 실행일', type: 'date' },
  { name: 'gap', label: '회차 간격 (개월)' },
];

type LoanSetupFormProps = {
  value?: LoanSetup;
  onCreate: (setup:LoanSetup, rounds:LoanRound[]) => void;
  onCancel?: () => void; //회차가 이미 있을 때만
};

export default function LoanSetupForm({value=EMPTY_SETUP, onCreate, onCancel}:LoanSetupFormProps) {
  const [setup, setSetup] = useState(value);
  const rounds = makeRounds(setup);

  const handleSubmit = (e:SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (rounds.length) onCreate(setup, rounds);
  };

  return (
    <form className={styles.card} noValidate onSubmit={handleSubmit}>
      <h2 className={styles.cardTitle}>중도금 일정을 만들어 볼까요?</h2>
      <p className={styles.help}>모집공고문에 있는 값을 넣으면 회차를 자동으로 나눠요. 나중에 회차별로 고칠 수 있어요.</p>
      {FIELDS.map(({name, label, type}) => (
        <FieldGroup key={name} forid={`loan-${name}`} label={label}>
          <input
            className={fieldStyles.input}
            id={`loan-${name}`}
            type={type ?? 'text'}
            inputMode={type ? undefined : 'numeric'}
            value={setup[name]}
            onChange={(e) => setSetup({ ...setup, [name]: e.target.value })}
          />
        </FieldGroup>
      ))}
      <p className={styles.preview} role="status">
        {rounds.length
          ? `${rounds.length}회 × ${formatManwon(rounds[0].amount)} · 마지막 실행 ${formatDate(rounds[rounds.length - 1].date, 'YYYY.MM.DD')}`
          : '값을 모두 입력해 주세요'}
      </p>
      <div className={styles.actions}>
        {onCancel && <Button variant="outline" onClick={onCancel}>취소</Button>}
        <Button type="submit">회차 만들기</Button>
      </div>
    </form>
  );
}
