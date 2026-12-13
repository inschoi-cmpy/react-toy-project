import { ReactNode, Ref } from 'react';
import styles from './Modal.module.css';

type ModalProps = {
  ref: Ref<HTMLDialogElement>
  title: string;
  description: string;
  children: ReactNode;
};

export default function ConfirmModal({ref, title, description, children}:ModalProps) {
  return (
    <dialog ref={ref} className={styles.modal}>
      <h2 className={styles.modalTitle}>{title}</h2>
      <p className={styles.modalBody}>{description}</p>
      <div className={styles.modalActions}>
        {children}
      </div>
    </dialog>
  );
}