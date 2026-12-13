import styles from './PageHeader.module.css';
import BackButton from '../Button/BackButton';

import { ReactNode } from 'react';

type HeaderProps = {
  buttonFlag?: Boolean;
  backConfirm?: {title:string, description:string};
  children: ReactNode;
}

export default function PageHeader({buttonFlag=false, backConfirm, children}:HeaderProps) {
  return (
    <header className={styles.pageHeader}>
      { buttonFlag && 
        <BackButton confirm={backConfirm}/> 
      }
      <h1 className={styles.pageHeaderTitle}>{children}</h1>
    </header>
  );
}