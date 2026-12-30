import Link from 'next/link';

import styles from './Home.module.css';

import { useItemList, useLocalStorage } from '../../util/useLocalStorage';
import { DEFAULT_COST_DATA, formatShortWon, getCostRows, getPurchase, toWonCostData } from '../../util/CostUtil';
import { COST_STORAGE_KEY, LOAN_STORAGE_KEY } from '../../constants/storagekey';

import type { LoanPlan } from '../../types/loan';

//D-day 카드 아래쪽의 총 구매 비용 한 줄. 누르면 자금 탭으로 간다
export default function FundsLine({moveInDate}:{moveInDate:string}) {
  const itemList = useItemList();
  const plan = useLocalStorage<LoanPlan | null>(LOAN_STORAGE_KEY, null);
  const costData = toWonCostData(useLocalStorage(COST_STORAGE_KEY, DEFAULT_COST_DATA));

  const { total } = getPurchase(plan, costData, getCostRows(costData, plan, itemList, moveInDate), moveInDate);
  if (total <= 0) return null; //자금 정보를 입력하기 전에는 보여주지 않는다

  return (
    <Link className={styles.ddayFunds} href="/loan">
      <span>총 구매 비용</span>
      <strong>{formatShortWon(total)} ›</strong>
    </Link>
  );
}
