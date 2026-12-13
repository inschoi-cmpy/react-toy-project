import { ReactNode } from 'react';
import styles from './Field.module.css';

type FieldProps = {
  forid: string;
  label: string;
  count?: string;
  children: ReactNode;
};

export default function FieldGroup({forid, label, count, children}:FieldProps) {
  return (
      <div className={styles.field}>
        <div className={styles.fieldHeader}>
          <label className={styles.fieldLabel} htmlFor={forid}>{label}</label>
          {count !== undefined && <span className={styles.fieldCount}>{count}</span>}
        </div>
        {children}
      </div>
  );
}