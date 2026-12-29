# To-Do 관리 (toy-project)

챙겨야 할 일정과 할일을 기록하는 **모바일 중심 웹 앱**입니다.
Next.js App Router와 React 학습을 목적으로 만든 토이 프로젝트이며, 별도 서버 없이 **브라우저 localStorage**에 데이터를 저장합니다.

Vercel URL : https://react-toy-project-todo.vercel.app/calendar

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 프레임워크 | Next.js 16.4.6 (App Router, Turbopack) |
| UI | React 19.3.0 |
| 언어 | TypeScript 5 |
| 스타일 | CSS Modules + CSS 변수(디자인 토큰), Tailwind CSS 4.3.3 |
| 날짜 | Day.js (ko 로케일) |
| 저장소 | 브라우저 localStorage |
| 린트 | ESLint 9 (`eslint-config-next`) |

## 시작하기

Node.js **20.9.0 이상**이 필요합니다.

```bash
npm install     # 최초 1회
npm run dev
```

실행 후 [http://localhost:3000](http://localhost:3000) 으로 접속합니다.

### 스크립트

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 (Turbopack) |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드 결과물 실행 |
| `npm run lint` | ESLint 검사 |

> Next 16은 같은 디렉터리에서 dev 서버 중복 실행을 막습니다.
> `Another next dev server is already running` 에러가 뜨면 기존 서버를 쓰거나, 안내된 PID를 종료한 뒤 다시 실행하세요.

## 화면 구성

| 경로 | 설명 |
|---|---|
| `/` | 각 화면으로 이동하는 링크 모음 (개발용 인덱스) |
| `/items` | 일정 목록 — 유형·카테고리 필터, 섹션별 그룹핑, 완료 체크 |
| `/items/new` | 일정 등록 |
| `/items/[id]/edit` | 일정 수정 |
| `/calendar` | 월 단위 캘린더 *(작업 중)* |

## 주요 기능

### 일정 / 할일 두 가지 유형
- **일정(event)**: 시작일·종료일을 가지는 기간 항목
- **할일(task)**: 마감일과 완료 여부를 가지는 항목

### 카테고리
`계약`, `옵션`, `대출`, `입주`, `기타` 5종. 각 카테고리는 전용 색상 토큰을 가집니다.
→ `app/constants/category.ts`

### 섹션별 자동 분류
목록은 오늘 날짜를 기준으로 4개 섹션에 자동 배치됩니다.

| 섹션 | 조건 |
|---|---|
| 지난 할일 | 마감일이 지난 미완료 할일 |
| 이번 달 | 대상일이 이번 달인 항목 |
| 이후 | 다음 달 이후이거나 날짜가 없는 항목 |
| 완료·지난 항목 | 완료된 할일, 종료된 일정 (접기/펼치기) |

→ `app/items/page.tsx`의 `getSectionKey()`

### 필터
하단 시트 모달에서 카테고리와 완료 항목 표시 여부를 선택합니다. → `app/components/BottomModal/FilterModal.tsx`

## 디렉터리 구조

```
app/
├── layout.tsx                 # 루트 레이아웃 (appShell, 뷰포트 설정)
├── page.tsx                   # 개발용 인덱스 페이지
├── calendar/page.tsx          # 캘린더 화면
├── items/
│   ├── page.tsx               # 일정 목록
│   ├── new/page.tsx           # 일정 등록
│   └── [id]/edit/page.tsx     # 일정 수정
├── components/                # 화면 단위 컴포넌트 + CSS Module
│   ├── BottomModal/           # 필터 하단 시트
│   ├── Button/                # Button, IconButton, FabButton, BackButton
│   ├── Calendar/
│   ├── Field/                 # 폼 입력 필드
│   ├── ItemForm/              # 등록·수정 공용 폼
│   ├── ItemList/              # 목록, 빈 상태
│   ├── Modal/                 # 확인 모달
│   └── PageHeader/
├── constants/
│   ├── category.ts            # 카테고리 정의
│   ├── section.ts             # 목록 섹션 정의
│   └── storagekey.ts          # localStorage 키
├── util/
│   ├── DateUtil.ts            # 날짜 포맷·비교·D-Day·달력 계산
│   ├── LocalStorageUtil.ts    # JSON 저장/조회 (제네릭)
│   └── RecordUtil.ts          # Record → [key, value][] 변환
└── styles/
    ├── tokens.css             # 디자인 토큰 (색상, 크기)
    └── base.css               # 기본 리셋·공통 스타일
```

## 설계 메모

### 날짜 처리는 DateUtil로 일원화
컴포넌트는 `Dayjs` 객체 대신 **`'YYYY-MM-DD'` 문자열**만 다룹니다.
Day.js 의존성은 `app/util/DateUtil.ts` 안에만 두고, 포맷·비교·연산은 모두 이 모듈의 함수를 통해 수행합니다.

### 렌더 중 `new Date()` 금지
`cacheComponents`가 켜져 있어 렌더 단계에서 현재 시각을 읽으면 빌드가 실패합니다.
오늘 날짜는 `useEffect` 안에서 구해 state에 담습니다. (상세: [TROUBLESHOOTING.md](./TROUBLESHOOTING.md))

### Tailwind와 CSS Modules 병행
`next.config.ts`의 Turbopack 규칙으로 `*.module.css`를 **제외한** CSS에만 Tailwind 로더를 적용합니다.
컴포넌트 스타일은 CSS Modules, 전역 토큰은 CSS 변수를 사용합니다.

## 관련 문서

- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) — 개발 중 마주친 이슈와 해결 과정 기록
- `AGENTS.md` — `next dev`가 자동 생성·관리하는 파일 (직접 수정하지 않음)
