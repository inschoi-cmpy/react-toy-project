'use client';

import { useState, useLayoutEffect, ChangeEvent, SubmitEvent, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';

import styles from './ItemForm.module.css';
import fieldStyles from '../Field/Field.module.css';
import btnStyles from '../Button/Button.module.css';

import FieldGroup from '../Field/Field';
import ItemButton from '../Button/Button';
import ConfirmModal from '../Modal/Modal';

import { saveJsonToLocalStorage, loadJsonFromLocalStorage } from '../../util/LocalStorageUtil';
import { useItemList } from '../../util/useLocalStorage';
import { entriesOf } from '../../util/RecordUtil';

import { TODO_LIST_STORAGE_KEY } from '../../constants/storagekey';
import { CATEGORY, CategoryKey } from '../../constants/category';

import type { Item, ItemForm } from '../../types/item';

type ItemFormProps = {
  mode: 'add' | 'edit';
};

type InputError = {
  title?: boolean;
  dueDate?: boolean;
  startDate?: boolean;
  endDate?: boolean;
};

// interface ItemForm {
//   type: 'event' | 'task';
//   title: string;
//   category: CategoryKey;
//   dueDate?: string;
//   dueTime?: string;
//   startDate?: string;
//   endDate?: string;
//   startTime?: string;
//   memo?: string;
//   important: boolean;
//   completed: boolean;
// };

// interface Item extends ItemForm {
//   id: string;
// }

const DefaultItemForm: ItemForm = {
  type: 'task',
  title: '',
  category: 'contract',
  dueDate: '',
  dueTime: '',
  startDate: '',
  endDate: '',
  startTime: '',
  memo: '',
  important: false,
  completed: false
};

export default function ItemFormPage({ mode }:ItemFormProps) {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null); //modal
  const { id } = useParams<{id: string}>(); //param
  const isEdit = id !== undefined && mode === 'edit';
  const savedItem = useItemList().find((item) => isEdit && item.id === id); //수정할 항목
  const [changes, setChanges] = useState<Partial<ItemForm>>({}); //사용자가 바꾼 값만 보관
  const itemForm: ItemForm = { ...DefaultItemForm, ...savedItem, ...changes }; //뒤에 있는 값이 우선
  const [inputError, setInputError] = useState<InputError>({
    title: false,
    dueDate: false,
    startDate: false,
    endDate: false
  });

  //input, textarea - change 이벤트
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type} = e.target;
    const changeValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setChanges((prev) => ({ ...prev, [name]: changeValue}));
  };

  //등록/수정 이벤트
  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if(!checkValidation()){
      return;
    }

    const items = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);
    console.log(items);
    let isSaved = false;

    if(isEdit){ //edit
      const changeItems = items.map((item) => item.id === id ? {...item, ...itemForm} : item);

      isSaved = saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeItems);
    }else{ //add
      const newItem: Item = {
        id: crypto.randomUUID(),
        ...itemForm
      };
      isSaved = saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, [...items, newItem]);
    }

    if(!isSaved){
      alert('저장하지 못했어요. 다시 시도해 주세요.');
      return;
    }

    alert('save complete');
    router.push('/items'); //home 이동
  };

  //삭제 이벤트
  const handleDelete = () => {
    const oldItems = loadJsonFromLocalStorage<Item[]>(TODO_LIST_STORAGE_KEY, []);
    const changeItems = oldItems.filter((item) => item.id !== id);

    if(!saveJsonToLocalStorage(TODO_LIST_STORAGE_KEY, changeItems)){
      alert('삭제하지 못했어요. 다시 시도해 주세요.');
      return;
    }

    setChanges(itemForm); //목록에서 지워져도 이동하기 전까지 화면의 내용을 유지한다
    alert('delete complete');

    modalRef.current?.close();
    router.push('/items'); //home 이동
  };

  //화면을 나가면 저장하지 않은 입력값과 오류 표시를 비운다
  useLayoutEffect(() => {
    return () => {
      setChanges({});
      setInputError({});
    };
  }, []);

  function checkValidation(): boolean{
    const errors: InputError = {
      title: !itemForm.title.trim(),
      dueDate: itemForm.type === 'task' && !itemForm.dueDate,
      startDate: itemForm.type === 'event' && !itemForm.startDate,
      endDate: itemForm.type === 'event' && !!itemForm.startDate && !!itemForm.endDate && itemForm.endDate < itemForm.startDate
    };
    setInputError(errors);

    return !Object.values(errors).some(Boolean);
  }

  return (
    <>
      <form className={styles.itemForm} noValidate onSubmit={handleSubmit}>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>유형</legend>
          <div className={styles.segment}>
            <label className={styles.segmentItem}>
              <input
                className={styles.hiddenRadio}
                type="radio"
                name="type"
                value="event"
                checked={itemForm.type === 'event'}
                onChange={handleChange}
                />
              일정
            </label>
            <label className={styles.segmentItem}>
              <input
                className={styles.hiddenRadio}
                type="radio"
                name="type"
                value="task"
                checked={itemForm.type === 'task'}
                onChange={handleChange}
                />
              할일
            </label>
          </div>
        </fieldset>

        <FieldGroup forid="title" label="제목 (필수)" count={`${itemForm.title.length}/50`}>
          <input className={fieldStyles.input}
            id="title"
            name="title"
            type="text"
            value={itemForm.title}
            maxLength={50}
            onChange={handleChange}
            aria-required="true"
            aria-invalid={inputError.title}
            aria-describedby={inputError.title ? "title-error" : undefined}
            />
          {inputError.title && <p className={fieldStyles.fieldError} id="title-error">제목을 입력해 주세요.</p>}
        </FieldGroup>
        
        <fieldset className={styles.group}>
          <legend className={styles.legend}>카테고리</legend>
          <div className={styles.chipList}>
          {entriesOf(CATEGORY).map(([key, val]) => {
            return (
              <label className={styles.chip} key={key}>
                <input className={styles.hiddenRadio} type="radio" name="category" value={key} checked={itemForm.category === key} onChange={handleChange}/>
                <span className={styles.chipDot} data-category={key} aria-hidden="true"></span>
                {val}
              </label>
            );
          })}
          </div>
        </fieldset>

        {itemForm.type === 'task' &&
        <div className={styles.dateFields}>
          <FieldGroup forid="dueDate" label="마감일 (필수)">
            <input className={fieldStyles.input} id="dueDate" name="dueDate" type="date" value={itemForm.dueDate} aria-required="true" aria-invalid={inputError.dueDate} aria-describedby={inputError.dueDate ? "dueDate-error" : undefined} onChange={handleChange}/>
            {inputError.dueDate && <p className={fieldStyles.fieldError} id="dueDate-error">마감일을 선택해 주세요.</p>}
          </FieldGroup>
          <FieldGroup forid="time" label="마감 시간 (선택)">
            <input className={fieldStyles.input} id="dueTime" name="dueTime" type="time" value={itemForm.dueTime} onChange={handleChange}/>
          </FieldGroup>
        </div>
        }

        {itemForm.type === 'event' &&
        <div className={styles.dateFields}>
          <FieldGroup forid="startDate" label="시작일 (필수)">
            <input className={fieldStyles.input} id="startDate" name="startDate" type="date" value={itemForm.startDate} aria-required="true" aria-invalid={inputError.startDate} aria-describedby={inputError.startDate ? "startDate-error" : undefined} onChange={handleChange}/>
            {inputError.startDate && <p className={fieldStyles.fieldError} id="startDate-error">시작일을 선택해 주세요.</p>}
          </FieldGroup>
          <FieldGroup forid="endDate" label="종료일 (선택)">
            <input className={fieldStyles.input} id="endDate" name="endDate" type="date" value={itemForm.endDate} aria-invalid={inputError.endDate} aria-describedby={inputError.endDate ? "endDate-error" : undefined} onChange={handleChange}/>
            {inputError.endDate && <p className={fieldStyles.fieldError} id="endDate-error">종료일은 시작일과 같거나 이후여야 해요.</p>}
          </FieldGroup>
          <FieldGroup forid="time" label="시작 시간 (선택)">
            <input className={fieldStyles.input} id="startTime" name="startTime" type="time" value={itemForm.startTime} onChange={handleChange}/>
          </FieldGroup>
        </div>
        }

        <FieldGroup forid="memo" label="메모 (선택)" count={`${itemForm.memo === undefined ? 0 : itemForm.memo.length}/500`}>
          <textarea
            className={fieldStyles.textarea}
            id="memo"
            name="memo"
            value={itemForm.memo}
            onChange={handleChange}
            maxLength={500}
            placeholder="준비물, 연락처 등"></textarea>
        </FieldGroup>

        <label className={styles.important}>
          <span className={styles.importantLabel}>
            <svg className={styles.importantIcon} width="20" height="20" viewBox="0 0 24 24" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>
            중요 표시
          </span>
          <input className={styles.importantCheck} type="checkbox" name="important" checked={itemForm.important} onChange={handleChange}/>
        </label>

        {!isEdit &&
          <ItemButton type='submit' variant='primary'>등록</ItemButton>
        }
        
        {isEdit && 
          <div className={btnStyles.buttonRow}>
            <ItemButton type='button' variant='dangerOutline' onClick={() => modalRef.current?.showModal()}>삭제</ItemButton>
            <ItemButton type='submit' variant='primary'>수정</ItemButton>
          </div>
        }
      </form>

      <ConfirmModal
        ref={modalRef}
        title='일정 삭제'
        description={`’${itemForm.title}’을 삭제할까요? 삭제하면 되돌릴 수 없어요.`}
      >
          <ItemButton type='button' size='small' variant='outline' onClick={() => modalRef.current?.close()}>취소</ItemButton>
          <ItemButton type='button' size='small' variant='danger' onClick={handleDelete}>삭제</ItemButton>
      </ConfirmModal>
    </>
  );
}