import { Ref, SubmitEvent, useState } from 'react';

import styles from './Home.module.css';
import modalStyles from '../Modal/Modal.module.css';
import fieldStyles from '../Field/Field.module.css';

import FieldGroup from '../Field/Field';
import ItemButton from '../Button/Button';

type MoveInDateModalProps = {
  ref: Ref<HTMLDialogElement>;
  value: string;
  onSave: (date:string) => void;
  onCancel: () => void;
};

export default function MoveInDateModal({ref, value, onSave, onCancel}:MoveInDateModalProps) {
  const [date, setDate] = useState(value);
  const [isError, setIsError] = useState(false);

  const handleSubmit = (e:SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if(!date){
      setIsError(true);
      return;
    }
    onSave(date);
  };

  //저장하지 않고 닫으면(취소, Esc) 입력값을 되돌린다
  const handleClose = () => {
    setDate(value);
    setIsError(false);
  };

  return (
    <dialog ref={ref} className={modalStyles.modal} aria-labelledby="move-in-title" onClose={handleClose}>
      <h2 className={modalStyles.modalTitle} id="move-in-title">입주일 입력</h2>
      <form className={styles.moveInForm} noValidate onSubmit={handleSubmit}>
        <FieldGroup forid="moveInDate" label="입주일 (필수)">
          <input
            className={fieldStyles.input}
            id="moveInDate"
            name="moveInDate"
            type="date"
            value={date}
            aria-required="true"
            aria-invalid={isError}
            aria-describedby={isError ? 'moveInDate-error' : undefined}
            onChange={(e) => { setDate(e.target.value); setIsError(false); }}
          />
          {isError && <p className={fieldStyles.fieldError} id="moveInDate-error">입주일을 선택해 주세요.</p>}
        </FieldGroup>
        <div className={modalStyles.modalActions}>
          <ItemButton type='button' size='small' variant='outline' onClick={onCancel}>취소</ItemButton>
          <ItemButton type='submit' size='small' variant='primary'>저장</ItemButton>
        </div>
      </form>
    </dialog>
  );
}
