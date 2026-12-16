# BookLog Web (북로그 웹)

BookLog의 프론트엔드입니다. 책 검색, 내 서재, 독서 기록, 독서모임과 모임 게시판 화면을 제공합니다.

- 개발 인원: 1명
- 백엔드 API: [lasldl/booklog](https://github.com/lasldl/booklog) (Spring Boot) — 설계, 트러블슈팅, 성능 개선 내용은 백엔드 저장소에 정리했습니다.

<br>

## 목차

1. [화면](#화면)
2. [기술 스택](#기술-스택)
3. [폴더 구조](#폴더-구조)
4. [주요 구현](#주요-구현)
5. [실행 방법](#실행-방법)
6. [앞으로 할 일](#앞으로-할-일)

<br>

## 화면

| 경로 | 화면 | 로그인 |
| --- | --- | --- |
| `/` | 홈 | - |
| `/signup`, `/login` | 회원가입, 로그인 (로그인 후 원래 보던 화면으로 복귀) | - |
| `/search` | 책 검색, 상태를 골라 서재에 담기, 더 보기 | 필요 |
| `/shelf` | 내 서재: 상태 탭, 상태 변경(시작일·완독일 자동 표시), 빼기 | 필요 |
| `/books/:bookId` | 책 상세: 책 정보, 모집 중인 모임 미리보기, 기록 작성, 공개 기록 목록 | 보기는 누구나 |
| `/records` | 내 기록: 공개/비공개 탭, 그 자리에서 수정·삭제 | 필요 |
| `/groups` | 독서모임 목록: 모집 중 / 마감 / 전체 / 내 모임 탭, 책별 모임 보기(`?bookId=`) | 보기는 누구나 |
| `/groups/new` | 모임 만들기 (내 서재의 책에서 선택) | 필요 |
| `/groups/:groupId` | 모임 상세: 신청·취소, 모임 나가기, 다시 신청 / 모임장의 승인·거절·내보내기, 모집 마감·다시 열기, 해산 / 모임 게시판 | 보기는 누구나 |
| `/groups/:groupId/posts/:postId` | 게시글 상세: 수정·삭제, 댓글 작성·삭제 | 참여 멤버 |

보는 사람에 따라 모임 상세 화면이 달라집니다.

| 보는 사람 | 화면 |
| --- | --- |
| 로그인 안 함 | 모임 정보 + 로그인 안내 |
| 신청 안 함 | 참여 신청 (모집 중일 때) |
| 신청 대기 | 신청 취소 |
| 참여 중 | 모임 나가기 + 모임 게시판 |
| 탈퇴함 | 다시 신청 (모집 중일 때) |
| 내보내짐 | 다시 신청할 수 없다는 안내 |
| 모임장 | 모집 마감·다시 열기, 해산, 신청자 관리(승인·거절·내보내기) + 모임 게시판(공지 고정) |

<br>

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| UI | React (JavaScript) |
| Build / Dev Server | Vite |
| Routing | React Router 7 |
| HTTP | Fetch API (직접 만든 `api` 함수) |
| 상태 관리 | React state + Context (로그인 정보) |
| 스타일 | CSS 하나 (`index.css`, CSS 변수 사용) |
| Lint | ESLint |

외부 상태 관리 라이브러리나 UI 라이브러리 없이 React 기본 기능으로 만들었습니다.

<br>

## 폴더 구조

```
src
├── api
│   └── client.js          # fetch 래퍼, 토큰 보관, 401 시 자동 재발급
├── auth
│   ├── AuthContext.jsx    # 로그인 회원 정보, login / logout
│   └── RequireAuth.jsx    # 로그인 필요한 경로 보호
├── components
│   ├── Layout.jsx         # 머리글, 메뉴, 계정 영역
│   ├── BookCover.jsx      # 표지 (없으면 "표지 없음")
│   ├── BookGroups.jsx     # 책 상세의 모집 중인 모임 미리보기
│   ├── GroupCard.jsx      # 모임 카드 (목록·내 모임·책 상세에서 공용)
│   ├── GroupBoard.jsx     # 모임 게시판 목록, 글쓰기, 공지 고정
│   ├── PostForm.jsx       # 게시글 작성·수정 겸용 폼
│   ├── RecordForm.jsx     # 기록 작성·수정 겸용 폼
│   ├── RecordItem.jsx     # 기록 한 줄 (책 상세·내 기록에서 공용)
│   └── ComingSoon.jsx     # 404 화면
├── constants              # 백엔드 enum 값 → 화면 문구
│   ├── readingStatus.jsx
│   ├── visibility.jsx
│   └── groupStatus.jsx
├── pages                  # 경로별 화면
│   ├── HomePage.jsx, LoginPage.jsx, SignupPage.jsx
│   ├── SearchPage.jsx, ShelfPage.jsx, BookDetailPage.jsx, MyRecordsPage.jsx
│   ├── GroupsPage.jsx, CreateGroupPage.jsx, GroupDetailPage.jsx
│   └── PostDetailPage.jsx
├── App.jsx                # 라우트 정의
├── main.jsx
└── index.css              # 구역별(공통, 레이아웃, 폼, …) 스타일
```

<br>

## 주요 구현

### 토큰 보관과 자동 재발급 (`api/client.js`)
- **access token은 메모리에만** 두고, **refresh token만 `localStorage`에** 저장합니다. 자주 쓰이는 access token을 저장소에 두지 않아 노출 범위를 줄이고, 새로고침하면 refresh token으로 access token을 다시 받아 로그인을 유지합니다.
- API가 401을 응답하면 토큰을 재발급한 뒤 **한 번만** 다시 요청합니다.
- 여러 요청이 동시에 401을 받아도 재발급 요청은 **한 번만** 나가도록, 진행 중인 재발급 Promise를 공유합니다. 백엔드가 refresh token을 재발급마다 교체(rotation)하기 때문에, 동시에 두 번 재발급하면 두 번째 요청이 이미 사용한 토큰으로 실패하게 됩니다.
- 재발급에 실패하면 토큰을 지우고 로그아웃 상태로 돌아갑니다.
- 로그인 없이 볼 수 있는 화면(책 상세, 모임 목록·상세)은 `auth: false`로 요청해, 로그인이 만료된 사용자가 들어와도 공개 화면은 정상적으로 보이게 했습니다.

### 로그인이 필요한 화면 보호 (`RequireAuth`)
로그인하지 않은 사용자가 보호된 경로에 들어오면 로그인 화면으로 보내면서 원래 주소를 넘기고, 로그인에 성공하면 그 주소로 돌아갑니다. 책 상세·모임 상세의 "로그인" 링크도 같은 방식으로 현재 화면으로 돌아오게 했습니다.

### 화면 이동 시 상태 초기화 (`key`)
책 A 상세에서 책 B 상세로 이동하면 같은 컴포넌트가 재사용되어 이전 데이터가 잠깐 남습니다. 경로 값(`bookId`, `groupId`)을 `key`로 넘겨 **값이 바뀌면 컴포넌트를 새로 만들도록** 해서, state를 하나하나 비우는 코드 없이 초기화했습니다. 모임 목록의 탭 전환, 게시판의 새 글·고정 후 목록 새로고침도 같은 방식입니다.

### 늦게 도착한 응답 무시
데이터를 불러오는 `useEffect`마다 정리 함수에서 `ignore` 표시를 남겨, 화면을 떠난 뒤 도착한 응답이 사라진 화면의 state를 바꾸지 않게 했습니다. 개발 모드의 StrictMode에서 effect가 두 번 실행되는 경우에도 안전합니다.

### 더 보기 중복 제거
목록 API는 "몇 번째부터 N개" 방식(offset)이라, 새 기록이나 글이 추가되면 다음 페이지에 이미 본 항목이 다시 올 수 있습니다. 더 보기로 이어 붙일 때 `id`로 중복을 걸러냅니다.

### 권한에 따른 버튼 표시
- 게시글·댓글의 수정·삭제 버튼은 서버가 보내 주는 `editable`, `deletable` 값만 보고 그립니다. 작성자·모임장 규칙을 프론트에 다시 구현하지 않아 규칙이 서버 한 곳에만 있습니다.
- "내가 모임장인지, 신청 상태가 무엇인지"는 닉네임 비교가 아니라 내 모임 API(`/members/me/groups`)의 결과로 판단합니다.
- 버튼을 숨기는 것은 편의일 뿐이고, 실제 권한 검사는 모두 서버에서 다시 합니다.

### XSS 방지
기록, 게시글, 댓글처럼 사용자가 입력한 글은 모두 `{content}` 형태로 넣어 React의 자동 이스케이프를 거칩니다. `dangerouslySetInnerHTML`은 사용하지 않습니다. 줄바꿈은 CSS(`white-space: pre-wrap`)로 표시합니다.

### 되돌릴 수 없는 동작
삭제, 내보내기, 해산은 확인창을 띄우고, 해산·글 삭제 후에는 `navigate(..., { replace: true })`로 이동해 뒤로 가기를 눌러도 사라진 화면으로 돌아가지 않게 했습니다.

<br>

## 실행 방법

### 필요 환경
- Node.js (LTS)
- 백엔드 서버 실행 ([booklog](https://github.com/lasldl/booklog)의 실행 방법 참고, 기본 `http://localhost:8080`)

### 실행
```bash
npm install
npm run dev
```

`http://localhost:5173`에서 확인할 수 있습니다.

개발 서버는 `/api`로 시작하는 요청을 `http://localhost:8080`으로 전달합니다(`vite.config.js`의 proxy). 브라우저 입장에서는 같은 주소로 요청하는 것이라 개발 중에는 CORS 설정이 필요 없습니다.

### 빌드
```bash
npm run build
```

<br>

## 앞으로 할 일

- [x] 회원가입·로그인, 책 검색, 내 서재
- [x] 책 상세, 기록 작성·수정·삭제, 내 기록
- [x] 독서모임 목록·만들기·상세, 신청·승인·탈퇴·내보내기·해산
- [x] 모임 게시판 (글·댓글·공지 고정)
- [ ] 배포 (정적 호스팅 + 백엔드 주소 연결, 배포 환경의 CORS 또는 프록시 설정)
- [ ] 내 기록·서재·내 모임 목록 페이징 (백엔드 작업과 함께)
- [ ] 화면 다듬기: 모바일 레이아웃, 로딩·빈 상태 디자인