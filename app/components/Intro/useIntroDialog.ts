import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

const SHRINK_MS = 820; //카드로 줄어드는 시간(620) + 사라지는 시간(180) + 여유
const FADE_MS = 200; //줄어들 카드가 없을 때: 사라지는 시간(180) + 여유
const CARD_RADIUS = 12; //D-day 카드의 모서리 (--radius-md)

/**
 * 전체 화면 <dialog>를 열고, 닫을 때 홈의 D-day 카드 위치로 줄어들게 한다
 * @param cardRef 홈의 D-day 카드. 카드가 없으면 줄어들지 않고 사라지기만 한다
 * @param onFinish 완전히 닫힌 뒤 실행할 함수
 */
export function useIntroDialog(cardRef: RefObject<HTMLElement | null>, onFinish: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [clipPath, setClipPath] = useState<string>();

  //화면이 그려지기 전에 열어서 홈 화면이 먼저 보이지 않게 한다
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    dialog?.focus(); //버튼에 포커스 테두리가 바로 보이지 않게 한다

    return () => dialog?.close(); //열린 채로 다른 화면에 가면 그 화면을 누를 수 없게 되므로 닫는다
  }, []);

  useEffect(() => {
    if(!isLeaving) return;

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(onFinish, isReduced ? 0 : clipPath ? SHRINK_MS : FADE_MS);

    return () => clearTimeout(timer);
  }, [isLeaving, clipPath, onFinish]);

  const leave = () => {
    const dialog = dialogRef.current?.getBoundingClientRect();
    const card = cardRef.current?.getBoundingClientRect();

    if(dialog && card){
      const top = card.top - dialog.top;
      const right = dialog.right - card.right;
      const bottom = dialog.bottom - card.bottom;
      const left = card.left - dialog.left;

      setClipPath(`inset(${top}px ${right}px ${bottom}px ${left}px round ${CARD_RADIUS}px)`);
    }
    setIsLeaving(true);
  };

  //브라우저가 직접 닫은 경우 (Esc를 연달아 누름 등)
  const handleClose = () => {
    if(!dialogRef.current?.open) onFinish();
  };

  return { dialogRef, isLeaving, clipPath, leave, handleClose };
}
