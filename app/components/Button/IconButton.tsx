import { MouseEventHandler, ReactNode } from 'react';
import styles from './Button.module.css';

type ButtonProps = {
  size?: 'small' | 'normal';
  variant?: 'primary' | 'danger' |  'outline' | 'dangerOutline';
  onClick?: MouseEventHandler<HTMLButtonElement>;
  children: ReactNode;
};

const variantClass = {
  primary : styles.buttonPrimary,
  danger : styles.buttonDanger,
  outline : styles.buttonOutline,
  dangerOutline : styles.buttonDangerOutline,
};

export default function IconButton({size='normal', variant, onClick, children}:ButtonProps) {
  const clsName = [
    styles.iconButton, 
    variant !== undefined ? variantClass[variant] : '', 
    size === 'small' ? styles.buttonSmall : ''
  ].join(' ');
  
  return <button className={clsName} type='button' onClick={onClick}>{children}</button>;
}