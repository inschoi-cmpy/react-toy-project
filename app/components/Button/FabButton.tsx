import styles from './Fab.module.css';
import Link from 'next/link';

type ButtonProps = {
  href: string;
};

export default function FabButton({href}:ButtonProps) {
  
  return (
    <Link className={styles.fab} type="button" aria-label="일정 등록" href={href}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
    </Link>
  );
}