import { MouseEventHandler, ReactNode } from 'react';
import styles from './Button.module.css';

type ButtonProps = {
  type?: 'submit' | 'reset' | 'button';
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

export default function ItemButton({type='button', size='normal', variant='primary', onClick, children}:ButtonProps) {
  const clsName = [
    styles.button, 
    variantClass[variant], 
    size === 'small' ? styles.buttonSmall : ''
  ].join(' ');
  
  return <button className={clsName} type={type} onClick={onClick}>{children}</button>;
}