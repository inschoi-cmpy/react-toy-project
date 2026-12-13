# 트러블 슈팅 기록

## 2026-12-01 — `/items` 화면 CSS Modules 스타일 미적용

**증상**
- `/items` UI 깨짐. `className={styles.xxx}`로 바꾸자 스타일이 전부 사라짐
- 렌더링된 HTML에 `class` 속성이 없거나 `class="undefined undefined"`

**원인**
- `next.config.ts`의 turbopack 규칙이 `*.module.css`까지 일반 CSS로 처리함
  ```ts
  "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" }
  ```
- 클래스명이 해시되지 않아 `import styles` 객체가 비어 있음 → `styles.xxx === undefined`
- `globals.css` 주석 처리와는 무관

**해결**
- Tailwind 미사용 시: `turbopack.rules`의 `"*.css"` 규칙 삭제
- Tailwind 사용 시: 모듈 파일 제외
  ```ts
  condition: { not: { path: /\.module\.css$/ } }
  ```
- 설정 변경 후 dev 서버 재시작

**참고**
- 클래스 여러 개: ``className={`${styles.a} ${styles.b}`}``
- 다른 모듈의 클래스(`Button.module.css`의 `.iconButton` 등)는 해당 파일을 import해야 사용 가능

## 2026-12-01 — `/items/[id]/edit` `useParams()` Suspense 에러

**증상**
```
Error: Route "/items/[id]/edit": Next.js encountered URL data `useParams()`
in a Client Component outside of `<Suspense>`.
```

**원인**
- `next.config.ts`의 `cacheComponents: true` → Next가 빌드 시 페이지를 미리 렌더링
- `[id]`는 요청 시점에만 알 수 있는 값이라, 이를 읽는 컴포넌트는 미리 렌더링 불가
- 어디까지 미리 만들고 어디부터 나중에 채울지 경계(`<Suspense>`)가 없어 에러 발생
- `useParams`, `useSearchParams`, page의 `params`, `cookies` 등 요청마다 달라지는 값 모두 해당

**해결**
- 해당 컴포넌트를 `<Suspense>`로 감쌈 (헤더 등 정적 부분은 밖에 둠)
  ```tsx
  <PageHeader buttonFlag>일정 수정</PageHeader>
  <Suspense fallback={<p>불러오는 중...</p>}>
    <ItemForm mode="edit" />
  </Suspense>
  ```
- 또는 `cacheComponents` 끄기 → Suspense 필수 아님 (페이지를 요청마다 통째로 렌더링)

**참고**
- 현재는 데이터가 localStorage라 `cacheComponents` 이득이 거의 없음. 서버/DB 연동 시 다시 검토
- localStorage는 서버에 없으므로 읽기는 `useEffect` 안에서

## 2026-12-02 — `/items` 렌더 중 `new Date()` 호출로 빌드 실패

**증상**
- `groupBySection` 안에서 `today`를 계산하자 `next build` 실패 (`/items` prerender 에러)
```
Error: Route "/items": Next.js encountered the unstable value `new Date()` in a Client Component.
This value would be evaluated during the prerender, instead of recomputed on each visit.
Export encountered an error on /items/page: /items, exiting the build.
```

**원인**
- `cacheComponents: true` → 빌드 시 Client Component도 미리 렌더링
- 렌더 중 호출한 `new Date()`는 빌드 시점 값으로 굳어 방문할 때마다 다시 계산되지 않음 → Next가 에러로 막음
- `Math.random()`, `crypto.randomUUID()`도 동일

**해결**
- `today`를 state로 두고 `useEffect` 안에서 세팅 → 브라우저에서만 계산
  ```tsx
  const [today, setToday] = useState('');
  useEffect(() => {
    setToday(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }));
  }, []);
  ```
- 함수에는 인자로 전달: `groupBySection(items, today)`, `useMemo` deps에 `today` 포함

**참고**
- 전역(모듈 최상단) `const today = new Date()...`는 빌드 에러는 안 나지만 잘못된 방법
  - 렌더 중 호출로 감지되지 않아 문제가 숨겨짐
  - 서버: 빌드 시점 날짜가 정적 HTML에 고정 / 브라우저: 페이지 로드 시점 값에서 안 바뀜 (자정이 지나도 새로고침 전까지 어제 기준)
- dev 서버에서는 터미널 로그에 안 나올 수 있음 → 브라우저 dev overlay 또는 `next build`로 확인

## 2026-12-03 — `/items/new` 재진입 시 이전 입력값이 남아 있음

**증상**
- 등록 후 목록(`/items`)에서 다시 `/items/new`로 이동하면 이전에 입력한 값이 input에 그대로 남아 있음

**원인**
- `cacheComponents: true` → 페이지 이동 시 이전 페이지를 언마운트하지 않고 React `<Activity>`로 숨김(`display: none`)
- 컴포넌트 state(`itemForm`)가 보존되어 `useState(DefaultItemForm)` 초기값이 다시 적용되지 않음
- 최대 3개 라우트까지 보존 (문서: `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`)

**해결**
- `useLayoutEffect` cleanup에서 폼 초기화 (페이지가 숨겨질 때 실행됨)
  ```tsx
  useLayoutEffect(() => {
    return () => {
      if (!isEdit) setItemForm(DefaultItemForm);
    };
  }, []);
  ```

**참고**
- 다른 방법: 등록 성공 시 `handleSubmit`에서 직접 초기화 / `useRouter().bfcacheId`를 `key`로 사용해 push 이동마다 새로 마운트
- 숨겨진 페이지가 다시 보이면 Effect가 재실행됨 → 목록은 `useEffect`에서 localStorage를 다시 읽어 정상 반영
- 수정 화면도 `id`가 바뀌어도 이전 값이 남을 수 있으므로 `useEffect` deps에 `id` 포함 권장

## 2026-12-09 — `/items` 필터 초기화가 필터 모달에 반영되지 않음

**증상**
- 빈 상태 UI의 "필터 초기화" 클릭 후 필터 모달을 열면 이전에 선택한 값이 그대로 남아 있음

**원인**
- `FilterModal`의 `useState(value)`는 처음 마운트될 때만 `value`를 초기값으로 사용
- `<dialog>`는 닫혀 있어도 마운트 상태 유지 → 부모 `filter`가 바뀌어 `value` prop이 달라져도 모달 내부 state는 그대로

**해결**
- `FilterModal`에 `key`를 주어 부모 `filter`가 바뀌면 새로 마운트
  ```tsx
  <FilterModal key={JSON.stringify(filter)} ref={modalRef} value={filter} ... />
  ```
- `key`는 문자열/숫자만 가능 → 객체는 `JSON.stringify`로 변환 (내용이 같으면 같은 key라 불필요한 재마운트 없음)

**참고**
- `useEffect`/`useLayoutEffect`에서 `setFilter(value)`로 맞추는 방법은 비추천: 이전 값으로 한 번 렌더 후 다시 렌더 (2번 렌더), `react-hooks/set-state-in-effect` 린트 경고
- 적용 없이 닫았을 때(X, Esc) 선택값을 버리려면 `<dialog onClose={() => setFilter(value)}>` 추가 (`onClose`는 모든 닫기에서 실행)
- React의 `key` 역할
  - 리렌더 시 React는 같은 자리의 컴포넌트를 **타입 + key**로 비교해 같은 컴포넌트인지 판단
  - key 같음 → 같은 컴포넌트로 보고 props만 갱신, state 유지 (`useState` 초기값 무시)
  - key 다름 → 다른 컴포넌트로 보고 기존 것 언마운트 후 새로 마운트, state 초기화 (`useState(value)` 다시 실행)
  - 리스트의 `key={item.id}`도 같은 원리 (순서가 바뀌어도 항목별 state/DOM 유지)
  - 단일 컴포넌트에 쓰면 "값이 바뀌면 새 컴포넌트로 취급"하는 리셋 용도
  - 주의: 재마운트 시 내부 state·DOM이 모두 새로 만들어짐 → 유지해야 할 입력값이 있는 컴포넌트에서 key를 자주 바꾸지 않기
