import { ReactNode, SubmitEvent, useLayoutEffect, useRef, useState } from 'react';

import styles from './Loan.module.css';
import fieldStyles from '../components/Field/Field.module.css';
import tabStyles from '../components/Tabs/Tabs.module.css';

import FieldGroup from '../components/Field/Field';
import Button from '../components/Button/Button';

import { COST_CATEGORY, formatWon } from '../util/CostUtil';
import { isValidDate } from '../util/DateUtil';

import type { Cost, CostCategory } from '../types/cost';

//아래에서 올라오는 입력 창
function Sheet({title, onClose, children}:{title:string; onClose: () => void; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);

  //화면에 나타나면 바로 연다
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    //Esc로 닫아도 화면에서 지워지도록 onCancel을 처리한다
    <dialog ref={ref} className={styles.sheet} aria-labelledby="sheet-title" onCancel={onClose}>
      <h2 className={styles.cardTitle} id="sheet-title">{title}</h2>
      {children}
    </dialog>
  );
}

//원 단위 금액 입력: 숫자만 받고 천 단위 쉼표를 넣어 보여준다
function WonInput({id, value, onChange}:{id:string; value:string; onChange: (value:string) => void}) {
  return (
    <input className={fieldStyles.input} id={id} type="text" inputMode="numeric" value={value && Number(value).toLocaleString('ko-KR')}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 12))}/>
  );
}

type CostSheetProps = {
  cost?: Cost; //없으면 새로 추가
  scheduled: boolean; //일정에 추가되어 있는지
  onSave: (cost:Cost, scheduled:boolean) => void;
  onDelete: () => void;
  onClose: () => void;
};

export default function CostSheet({cost, scheduled, onSave, onDelete, onClose}:CostSheetProps) {
  const [name, setName] = useState(cost?.name ?? '');
  const [amount, setAmount] = useState(cost ? String(cost.amount) : '');
  const [category, setCategory] = useState<CostCategory>(cost?.category ?? 'option');
  const [date, setDate] = useState(cost?.date ?? '');
  const [paid, setPaid] = useState(cost?.paid ?? false);
  //날짜 없이 저장한 비용은 날짜를 넣으면 일정에 추가되도록 켜 둔다
  const [isScheduled, setIsScheduled] = useState(cost?.date ? scheduled : true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e:SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) return setError('항목 이름을 입력해 주세요.');
    if (!(Number(amount) >= 1)) return setError('금액을 입력해 주세요.');
    if (date && !isValidDate(date)) return setError('납부 날짜를 다시 선택해 주세요.');

    const id = cost?.id ?? Date.now().toString(36);
    onSave({ id, name: name.trim(), amount: Number(amount), category, date, paid }, isScheduled);
  };

  return (
    <Sheet title={cost ? '비용 수정' : '비용 추가'} onClose={onClose}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <FieldGroup forid="costName" label="항목 이름">
          <input className={fieldStyles.input} id="costName" type="text" maxLength={30} value={name} onChange={(e) => setName(e.target.value)}/>
        </FieldGroup>
        <FieldGroup forid="costAmount" label="금액 (원)">
          <WonInput id="costAmount" value={amount} onChange={setAmount}/>
          {amount && <p className={styles.help}>{formatWon(Number(amount))}</p>}
        </FieldGroup>
        <FieldGroup forid="costCategory" label="분류">
          <select className={fieldStyles.input} id="costCategory" value={category} onChange={(e) => setCategory(e.target.value as CostCategory)}>
            {Object.entries(COST_CATEGORY).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </FieldGroup>
        <FieldGroup forid="costDate" label="납부 날짜 (선택)">
          <input className={fieldStyles.input} id="costDate" type="date" value={date} onChange={(e) => setDate(e.target.value)}/>
        </FieldGroup>
        <div className={tabStyles.segmented} role="group" aria-label="납부 상태">
          <button type="button" aria-pressed={!paid} onClick={() => setPaid(false)}>납부 예정</button>
          <button type="button" aria-pressed={paid} onClick={() => setPaid(true)}>납부 완료</button>
        </div>
        <label className={styles.check}>
          <input type="checkbox" checked={isScheduled} onChange={(e) => setIsScheduled(e.target.checked)}/>
          날짜가 있으면 일정에도 추가
        </label>
        {error && <p className={fieldStyles.fieldError} role="alert">{error}</p>}
        {cost &&
          <button className={styles.remove} type="button" onClick={() => isDeleting ? onDelete() : setIsDeleting(true)}>
            {isDeleting ? '한 번 더 누르면 삭제해요' : '삭제'}
          </button>
        }
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>취소</Button>
          <Button type="submit">저장</Button>
        </div>
      </form>
    </Sheet>
  );
}

export function BudgetSheet({budget, onSave, onClose}:{budget:number; onSave: (budget:number) => void; onClose: () => void}) {
  //저장은 원 단위, 예산 입력은 만원 단위
  const [value, setValue] = useState(budget ? String(budget / 10000) : '');
  const [error, setError] = useState('');
  const handleSubmit = (e:SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const next = Math.round(Number(value) * 10000);
    if (!(next >= 0)) return setError('예산을 만원 단위의 숫자로 입력해 주세요.');
    onSave(next);
  };

  return (
    <Sheet title="예산 설정" onClose={onClose}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <FieldGroup forid="budget" label="입주 총예산 (만원)">
          <input className={fieldStyles.input} id="budget" type="text" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)}/>
          <p className={styles.help}>비워 두면 예산을 쓰지 않아요.</p>
        </FieldGroup>
        {error && <p className={fieldStyles.fieldError} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>취소</Button>
          <Button type="submit">저장</Button>
        </div>
      </form>
    </Sheet>
  );
}
