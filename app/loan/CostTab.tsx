import { useState } from 'react';

import styles from './Loan.module.css';
import listStyles from '../components/ItemList/ItemList.module.css';
import tabStyles from '../components/Tabs/Tabs.module.css';

import { formatDate } from '../util/DateUtil';
import { formatExactWon, formatShortWon, type CostRow, type Purchase } from '../util/CostUtil';

const FILTERS = [['all', '전체'], ['todo', '납부 예정'], ['paid', '납부 완료']] as const;

type CostTabProps = {
  rows: CostRow[];
  purchase: Purchase;
  budget: number;
  notice: string; //대출에서 가져오지 못한 항목이 있을 때의 안내
  onToggle: (row:CostRow) => void;
  onEdit: (id:string) => void;
  onOpenTax: () => void;
  onOpenDetail: () => void;
};

export default function CostTab({rows, purchase, budget, notice, onToggle, onEdit, onOpenTax, onOpenDetail}:CostTabProps) {
  const [filter, setFilter] = useState<typeof FILTERS[number][0]>('all');

  const { total, loan, mine, paid } = purchase;
  const list = rows.filter((row) => filter === 'all' || (filter === 'paid') === row.paid);
  const percent = mine ? Math.min(100, Math.round(paid / mine * 100)) : 0;

  return (
    <>
      <button className={styles.summary} type="button" data-tab="cost" aria-haspopup="dialog" onClick={onOpenDetail}>
        <span className={styles.summaryHead}><span>총 구매 비용</span><span aria-hidden="true">자세히 ›</span></span>
        <strong>{formatShortWon(total)}</strong>
        <span className={styles.exact}>{formatExactWon(total)}</span>
        <span>내 돈 {formatShortWon(mine)}{loan > 0 && ` · 대출 ${formatShortWon(loan)}`}</span>
        <span className={styles.bar} aria-hidden="true"><span style={{ width: `${percent}%` }}></span></span>
        <span>지금까지 낸 돈 {formatShortWon(paid)}</span>
        <span>
          {!budget ? '예산을 설정하면 내 돈과 비교해 보여줘요'
            : mine > budget ? `내 돈이 예산 ${formatShortWon(budget)}보다 ${formatShortWon(mine - budget)} 많아요`
            : `내 돈 예산 ${formatShortWon(budget)} 중 ${formatShortWon(budget - mine)} 여유`}
        </span>
      </button>

      <section className={styles.section}>
        <div className={tabStyles.segmented} role="group" aria-label="납부 상태">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>

        {list.length === 0 &&
          <p className={styles.empty}>
            {rows.length === 0 ? <>기록한 비용이 없어요<br/>아래 + 버튼으로 추가해 보세요</> : '해당하는 비용이 없어요'}
          </p>
        }

        <ul className={styles.rounds}>
          {list.map((row) => {
            const sub = [row.category, row.date && formatDate(row.date, 'YYYY.MM.DD'), row.linked && '대출에서 가져옴'].filter(Boolean).join(' · ');
            const text = <span className={styles.roundText}>{row.name}<small>{sub}</small></span>;
            const amount = <strong className={styles.costAmount}>{formatExactWon(row.amount)}</strong>;

            return (
              <li key={row.id} className={styles.cost}>
                <input className={listStyles.itemCheckbox} type="checkbox" checked={row.paid} disabled={!row.checkable}
                  aria-label={`${row.name} 납부 완료`} onChange={() => onToggle(row)}/>
                {row.linked && row.id !== 'tax'
                  ? <span className={styles.costMain}>{text}{amount}</span>
                  : <button className={styles.costMain} type="button" aria-haspopup="dialog" onClick={() => row.linked ? onOpenTax() : onEdit(row.id)}>
                      {text}{amount}
                      {row.linked && <span className={styles.chevron} aria-hidden="true">›</span>}
                    </button>}
              </li>
            );
          })}
        </ul>
        <p className={styles.help}>{notice}</p>
      </section>
    </>
  );
}
