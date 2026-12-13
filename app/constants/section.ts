//일정 목록의 항목 정의
export const SECTION = {
  overDue : '지난 할일',
  thisMonth : '이번 달',
  later : '이후',
  done : '완료·지난 항목'
};

//return 'overDue' | 'thisMonth' | 'later' | 'done'
export type SectionKey = keyof typeof SECTION;