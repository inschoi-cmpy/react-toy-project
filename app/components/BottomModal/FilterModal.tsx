import { Ref, useState } from 'react';
import styles from './FilterSheet.module.css';
import formStyles from '../ItemForm/ItemForm.module.css';

import ItemButton from '../Button/Button';
import IconButton from '../Button/IconButton';

import { entriesOf } from '../../util/RecordUtil';
import { CATEGORY, CategoryKey } from '../../constants/category';

export type Filter = {
  category?: 'all' | CategoryKey;
  isDone?: boolean;
}

type FilterModalProps = {
  ref: Ref<HTMLDialogElement>;
  value: Filter;
  onApply: (filter:Filter) => void;
  onClose: () => void;
};

export const DEFAULT_FILTER: Filter = { category: 'all', isDone: true};

export default function FilterModal({ref, value, onApply, onClose}:FilterModalProps) {
  const [filter, setFilter] = useState<Filter>(value);

  return (
    <dialog ref={ref} className={styles.sheet} aria-labelledby="filter-title">
      <div className={styles.sheetHeader}>
        <h2 className={styles.sheetTitle} id="filter-title">필터</h2>
        <IconButton onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </IconButton>
      </div>
      
      <fieldset className={formStyles.group}>
        <legend className={formStyles.legend}>카테고리</legend>
        <div className={formStyles.chipList}>
          <label className={formStyles.chip}>
            <input className={formStyles.hiddenRadio} type="radio" name="filterCategory" value="all" checked={filter.category === 'all'} onChange={() => setFilter({...filter, category : 'all'})}/>
            전체
          </label>
          {entriesOf(CATEGORY).map(([key, val]) => {
            return (
              <label className={formStyles.chip} key={key}>
                <input className={formStyles.hiddenRadio} type="radio" name="filterCategory" value={key} checked={filter.category === key} onChange={() => setFilter({...filter, category : key})}/>
                <span className={formStyles.chipDot} data-category={key} aria-hidden="true"></span>
                {val}
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className={styles.sheetToggle}>
        완료·지난 항목 포함
        <input className={styles.sheetCheckbox} type="checkbox" name="includeDone" checked={filter.isDone} onChange={(e) => setFilter({...filter, isDone : !filter.isDone})}/>
      </label>
      <div className={styles.sheetActions}>
        <ItemButton type='button' variant='outline' onClick={() => setFilter(DEFAULT_FILTER)}>초기화</ItemButton>
        <ItemButton type='button' variant='primary' onClick={() => onApply(filter)}>적용</ItemButton>
      </div>
    </dialog>
  );
}