import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import styles from './CostDetail.module.css';

import { formatExactWon, formatShortWon, type Purchase } from '../util/CostUtil';

const COUNT_MS = 700; //금액이 올라가는 시간

type CostDetailProps = {
  purchase: Purchase;
  budget: number;
  onClose: () => void;
};

export default function CostDetail({purchase, budget, onClose}:CostDetailProps) {
  const ref = useRef<HTMLDialogElement>(null);

  const { total, loan, mine, paid, parts, isInterestMissing } = purchase;
  const largest = Math.max(1, ...parts.map((part) => part.amount));

  const [counted, setCounted] = useState(0);

  //화면에 나타나면 바로 연다
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : COUNT_MS;
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const progress = duration ? Math.min(1, (now - start) / duration) : 1;
      setCounted(Math.round(total * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    });

    return () => cancelAnimationFrame(frame);
  }, [total]);

  return (
    <dialog ref={ref} className={styles.detail} aria-labelledby="detail-title" onCancel={onClose}>
      <div className={styles.body}>
        <div className={styles.header}>
          <h2 id="detail-title">총 구매 비용</h2>
          <button type="button" aria-label="닫기" onClick={onClose}>×</button>
        </div>

        <p className={styles.amount}>
          <strong aria-hidden="true">{formatShortWon(counted)}</strong>
          <span>{formatExactWon(total)}</span>
        </p>

        {parts.length === 0 && <p className={styles.empty}>아직 입력한 비용이 없어요</p>}
        <ul className={styles.list}>
          {parts.map(({label, amount}, i) => (
            <li key={label} style={{ animationDelay: `${250 + i * 90}ms` }}>
              <span className={styles.row}><strong>{label}</strong><span>{formatExactWon(amount)}</span></span>
              <span className={styles.track} aria-hidden="true">
                <span style={{ width: `${Math.max(2, amount / largest * 100)}%`, animationDelay: `${250 + i * 90}ms` }}></span>
              </span>
            </li>
          ))}
        </ul>
        {isInterestMissing && <p className={styles.empty}>입주일을 입력하면 중도금 이자도 더해요.</p>}

        <p className={styles.footer}>
          {loan > 0 && <>대출 {formatExactWon(loan)}<br/></>}
          내 돈 {formatExactWon(mine)}<br/>
          지금까지 낸 돈 {formatExactWon(paid)} · 남은 돈 {formatExactWon(Math.max(0, mine - paid))}
          {budget > 0 && <><br/>{mine > budget ? `예산보다 ${formatShortWon(mine - budget)} 많아요` : `예산 ${formatShortWon(budget)} 중 ${formatShortWon(budget - mine)} 여유`}</>}
        </p>
      </div>
    </dialog>
  );
}
