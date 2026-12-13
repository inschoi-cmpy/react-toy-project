'use client';

import IconButton from './IconButton';
import ConfirmModal from '../Modal/Modal';
import ItemButton from '../Button/Button';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';

type BackButtonProps = {
  confirm?: {title:string, description:string};
};

export default function BackButton({ confirm }:BackButtonProps) {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null); //modal

  const handlerBack = () => {
    if(confirm){
      modalRef.current?.showModal();
    }else{
      router.back();
    }
  };

  return ( 
    <>
      <IconButton onClick={handlerBack}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
      </IconButton>

      {confirm &&
        <ConfirmModal
          ref={modalRef}
          title={confirm.title}
          description={confirm.description}
        >
            <ItemButton type='button' size='small' variant='outline' onClick={() => modalRef.current?.close()}>취소</ItemButton>
            <ItemButton type='button' size='small' variant='primary' onClick={() => {modalRef.current?.close(); router.back();}}>나가기</ItemButton>
        </ConfirmModal>
      }
    </>
  );
}