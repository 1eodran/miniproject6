# RE: VIEW (AIVLE 미니프로젝트 4 · 5)

책을 서재에 꽂고 리뷰와 독서 기록을 남기는 독서 기록 서비스입니다. 리뷰 내용을 바탕으로 OpenAI 이미지 모델로 책 표지를 만들고, 다른 회원의 서재와 리뷰도 둘러볼 수 있습니다.

> **6차 미니프로젝트(AWS CI/CD 배포) · 14조 꿈꾸던어른이되었조**
> - 4·5차 결과물을 AWS에 자동 배포·운영합니다. 백엔드: [1eodran/miniproject6-backend](https://github.com/1eodran/miniproject6-backend)
> - `main`: 5차 Spring 백엔드와 연동한 버전. 아래 문서는 5차 기준입니다.

[실행화면](#실행화면) · [주요 기능](#주요-기능) · [기술 스택](#기술-스택) · [아키텍처](#아키텍처) · [화면 흐름](#화면-흐름) · [실행 방법](#실행-방법) · [API](#api)

## 실행화면

### [로그인]
<img width="2518" height="1600" alt="로그인" src="https://github.com/user-attachments/assets/33c42984-86f4-4b82-8ae4-82a4a2b83a31" />

**로그인**
- 이메일, 비밀번호로 로그인 (JWT). 새로고침해도 로그인 유지
- 펼친 책 모양 화면에 RE: VIEW 로고와 안내 문구
- 회원가입 화면으로 바로 이동

### [모두의 서재 (메인)]
<img width="2518" height="1600" alt="메인화면" src="https://github.com/user-attachments/assets/94fad71b-2aa9-4bfb-80f0-9982d90fc2ea" />

**모두의 서재**
- 모든 회원이 읽는 중이거나 다 읽은 책을 최신순으로 서가에 꽂아 표시
- 책마다 AI 표지, 독서 상태 배지, 제목 / 저자, 작성자 닉네임 (내 책은 "내 리뷰")
- 제목, 저자, 내용, 닉네임 검색과 카테고리 탭 (권수 표시)
- 서가 맨 앞 "새 책 꽂기" 칸에서 바로 책 꽂기, 24칸 단위 더 보기

### [다른 회원의 리뷰]
<img width="2518" height="1600" alt="메인상세보기" src="https://github.com/user-attachments/assets/f52cf2fa-5830-4253-b6b2-c38b0cb82750" />

**리뷰 상세 (보기 전용)**
- 다른 회원의 표지, 별점, 리뷰, 읽은 기간 표시
- 위쪽 닉네임을 누르면 그 회원의 서재로 이동
- "내 서재에 꽂기"로 같은 책을 내 서재에 바로 꽂기

### [다른 회원의 서재]
<img width="2518" height="1600" alt="다른유저서재" src="https://github.com/user-attachments/assets/6962d5c6-2919-4005-ae2a-452485e11856" />

**회원 서재**
- 닉네임을 누르면 그 회원의 서재 전체를 보기 전용으로 표시
- 읽는 중, 완독, 읽고 싶은 책 권수와 독서 상태 탭
- 책을 누르면 그 회원의 리뷰 상세로 이동

### [새 책 꽂기]
<img width="2518" height="1600" alt="새책꼽기" src="https://github.com/user-attachments/assets/4e2268d4-68a7-4903-8a05-ecc4c5604762" />

**책 찾기**
- 전체 도서에서 제목, 저자로 검색해 고르기
- 이미 있는 책을 고르면 같은 책의 리뷰가 한곳에 모임
- 찾는 책이 없으면 "직접 입력하기"로 제목, 저자, 카테고리, ISBN(선택) 입력

<img width="2518" height="1600" alt="메인에서가져오기" src="https://github.com/user-attachments/assets/2e32c285-ecec-47a8-89f8-2cbaff301b26" />

**꽂기 폼**
- 고른 책의 제목, 저자, 카테고리는 공통 도서 정보라 고칠 수 없음
- 독서 상태(처음에는 읽고 싶은 책), 별점, 리뷰 입력과 유효성 검사
- 읽는 중이나 완독을 고르면 읽기 시작한 날, 완독한 날 입력 (비우면 자동)
- 왼쪽에 표지 미리보기, 저장한 뒤 상세에서 AI 표지 생성

### [내 책장]
<img width="2518" height="1600" alt="내책장" src="https://github.com/user-attachments/assets/8533258c-5320-4053-ade9-75b829bfe54e" />

**내 서재**
- 내가 꽂은 책을 서가로 표시 (표지, 상태 배지, 제목, 별점, 꽂은 날)
- 검색(제목, 저자, 내용), 독서 상태 필터, 카테고리 탭, 정렬 4종 (최신, 오래된, 별점, 제목)
- AI 표지가 없는 책은 제목에 따라 정해지는 색 표지에 제목과 저자 표시

### [내 책 상세 및 AI 표지 생성]
<img width="2518" height="1600" alt="내책장상세보기" src="https://github.com/user-attachments/assets/be79e55b-94a1-4b1a-a9c4-ae6749cce41d" />

**책 상세**
- 독서 상태 버튼(읽고 싶은 책 / 읽는 중 / 완독)으로 바로 변경, 저장 중에는 다른 버튼 잠금
- 독서 기록 합계(기록 수, 쪽수, 시간, 마지막 날)와 기록 목록
- 품질을 골라 AI 표지 생성 (GPT Image 2), 생성한 표지는 Supabase Storage에 저장되어 메인, 서재, 캘린더에 반영
- 수정, 삭제 (삭제는 확인창 후 처리)

### [독서 캘린더]
<img width="2518" height="1600" alt="캘린더" src="https://github.com/user-attachments/assets/06236661-a8f7-441d-82b5-a5c889f37892" />

**월별 캘린더**
- 날짜 칸마다 그날 완독한 책, 없으면 가장 많이 읽은 책의 표지 표시
- 완독한 날은 완독 배지, 그날 읽은 책이 더 있으면 +N 표시
- 이번 달 읽은 날, 총 쪽수, 총 독서 시간 요약

<img width="2518" height="1600" alt="캘린더 기록" src="https://github.com/user-attachments/assets/b433af4a-e3e3-4812-87c0-27b8cd1f2994" />

**날짜별 기록**
- 날짜를 누르면 그날 완독한 책과 독서 기록(쪽수, 시간, 메모) 목록
- "기록 추가"로 책, 날짜, 쪽수, 시간, 메모 기록, 기록마다 수정, 삭제
- 책 제목을 누르면 그 책 상세로 이동

## 주요 기능

- **회원**: 이메일, 비밀번호로 회원가입과 로그인 (JWT). 새로고침해도 로그인 유지
- **모두의 서재 (메인)**: 모든 회원이 읽는 중이거나 다 읽은 책과 리뷰를 최신순으로 표시, 24칸 단위 더 보기, 메인에서 바로 새 책 꽂기
- **회원 서재**: 닉네임을 누르면 그 회원의 서재와 상태별 권수를 보기 전용으로 표시
- **내 서재**: 독서 상태 탭, 카테고리 필터, 검색(제목, 저자, 내용), 정렬
- **새 책 꽂기**: 전체 도서에서 검색해 고르거나, 없으면 직접 입력 (ISBN은 선택 입력, 10자리나 13자리 형식 검사)
- **책 상세**: 리뷰, 별점, 읽은 기간, 독서 기록 합계와 목록. 독서 상태(읽고 싶은 책 / 읽는 중 / 완독)를 버튼으로 바로 변경
- **독서 캘린더**: 날짜별 독서 기록(쪽수, 시간, 메모) 작성과 수정. 달력 칸에 그날 가장 많이 읽은 책의 표지와 완독 배지 표시
- **AI 표지**: 제목, 저자, 리뷰로 표지 생성(품질 low / medium / high). 생성한 이미지는 백엔드가 Supabase Storage에 저장
- **불러오는 중 표시**: 서가 화면은 스켈레톤(빈 책)으로 표시

## 기술 스택

| 구분 | 사용 |
| --- | --- |
| 프론트엔드 | React 19, Vite, MUI |
| 백엔드 | Spring Boot (JWT 인증), PostgreSQL(Supabase), Supabase Storage — [aivlestudy/miniproject5](https://github.com/aivlestudy/miniproject5) |
| AI 표지 | OpenAI Images API (`gpt-image-2`), Vite 개발 서버 미들웨어로 프록시 |
| 린트 | oxlint |

## 아키텍처

```mermaid
flowchart LR
  subgraph Browser["브라우저 :5173"]
    UI["화면 컴포넌트<br/>PublicShelf / BookList / BookDetail / CalendarPage ..."]
    App["App.jsx<br/>상태 관리, 화면 전환"]
    API["api.js<br/>요청, JWT, 에러 문구"]
    UI <--> App
    App <--> API
  end
  subgraph Vite["Vite 개발 서버"]
    MW["/api/generate-cover<br/>server/generateCover.js"]
    ENV[(".env<br/>OPEN_API_KEY")]
    ENV -.-> MW
  end
  BE["Spring 백엔드 :8080<br/>/api/v1"]
  DB[("PostgreSQL<br/>Supabase")]
  ST[("Supabase Storage<br/>book-covers")]
  OAI["OpenAI Images API<br/>gpt-image-2"]

  API -->|"회원, 도서, 서재, 캘린더<br/>Bearer accessToken"| BE
  API -->|"표지 생성 요청"| MW
  MW -->|"Bearer 키"| OAI
  BE --> DB
  BE -->|"표지 PNG 업로드"| ST
```

- 데이터 요청은 모두 `src/api.js`를 거쳐 백엔드(`/api/v1`)로 갑니다. 화면 컴포넌트는 `api.js`의 함수만 사용합니다.
- accessToken은 메모리에, refreshToken은 localStorage에 둡니다. 401을 받으면 토큰을 한 번 재발급받아 다시 요청합니다.
- 표지 생성은 Vite 개발 서버가 `.env`의 키로 OpenAI를 대신 호출합니다. 키는 브라우저로 가지 않습니다.
- 생성한 표지는 백엔드에 보내면 백엔드가 Storage에 올리고 공개 URL만 DB에 저장합니다.

## 화면 흐름

```mermaid
flowchart LR
  LG["로그인 / 회원가입"] --> M["모두의 서재 (메인)"]
  M -->|"책"| PD["리뷰 상세 (보기 전용)"]
  M -->|"닉네임"| MS["회원 서재"]
  PD -->|"닉네임"| MS
  MS -->|"책"| PD
  PD -->|"내 서재에 꽂기"| F["꽂기 / 수정 폼"]
  M -->|"새 책 꽂기"| P["책 찾기"]
  S["내 서재"] -->|"새 책 꽂기"| P
  P -->|"책 고르기, 직접 입력"| F
  S -->|"책"| D["내 책 상세"]
  M -->|"내 책"| D
  D -->|"수정"| F
  F -->|"저장"| S
  D -->|"독서 상태 변경, AI 표지"| D
  C["독서 캘린더"] -->|"기록의 책 제목"| D
```

헤더에서 캘린더, 내 책장, 로그아웃으로 이동합니다. 로그인하지 않으면 로그인 화면만 보입니다.

## 폴더 구조

```
miniproject4/
└── my-app/                       # React 앱
    ├── server/generateCover.js   # /api/generate-cover 핸들러 (OpenAI 호출)
    ├── vite.config.js            # 위 핸들러를 개발 서버에 연결
    ├── public/logo.png           # RE: VIEW 로고
    └── src/
        ├── App.jsx               # 상태 관리, 화면 전환
        ├── api.js                # 백엔드 요청 (JWT, 재발급, 에러 문구, ApiError)
        ├── tokenStorage.js       # accessToken, refreshToken 보관
        ├── components/           # 화면 컴포넌트 (서가, 상세, 폼, 캘린더 등)
        └── utils/                # categories, formatDate, readingStatus, isbn
```

## 실행 방법

Node.js 20.19 이상(또는 22.12 이상)이 필요합니다.

1. 백엔드([aivlestudy/miniproject5](https://github.com/aivlestudy/miniproject5))를 `localhost:8080`에서 실행합니다. 실행 방법과 DB, Storage 설정은 백엔드 저장소 문서를 따릅니다.
2. React 앱을 실행합니다. → http://localhost:5173

```bash
cd my-app && npm install && npm run dev
```

### 환경 변수 (my-app/.env)

`.env`는 git에서 제외됩니다. 바꾼 뒤에는 `npm run dev`를 다시 시작합니다.

```
# AI 표지 생성용 OpenAI 키 (필수)
OPEN_API_KEY=sk-...

# 백엔드 주소 (선택, 기본값 http://localhost:8080/api/v1)
VITE_API_URL=http://localhost:8080/api/v1
```

> 수업 예제는 화면에서 OpenAI API 키를 직접 입력하는 방식이지만, 이 프로젝트는 `.env`로 처리했습니다. 키는 Vite 개발 서버만 읽으므로 브라우저에 노출되지 않습니다.

- 표지 생성은 `npm run dev`에서만 동작합니다. (`build` / `preview` 결과물은 미지원)

## API

백엔드 API의 전체 명세(요청, 응답, 에러 코드)는 백엔드 저장소의 `ERD.md`에 있습니다. 경로는 모두 `/api/v1` 기준이며, 회원가입, 로그인, 토큰 재발급을 뺀 모든 요청에 `Authorization: Bearer {accessToken}`이 필요합니다.

### 프론트가 사용하는 백엔드 API

| 구분 | 메서드 | 경로 | 화면 |
| --- | --- | --- | --- |
| 회원 | POST | `/auth/signup`, `/auth/login`, `/auth/reissue` | 회원가입, 로그인, 로그인 유지 |
| 회원 | GET | `/members/me` | 로그인 유지 |
| 회원 | GET | `/members/{memberId}`, `/members/{memberId}/user-books` | 회원 서재 |
| 도서 | GET | `/books?keyword=&page=&size=`, `/books/{bookId}` | 책 찾기 |
| 서재 | GET | `/user-books/public?page=&size=` | 모두의 서재 |
| 서재 | GET | `/user-books`, `/user-books/{userBookId}` | 내 서재, 책 상세 |
| 서재 | POST | `/user-books` | 꽂기 (`bookId` 또는 직접 입력한 `newBook`) |
| 서재 | PATCH | `/user-books/{userBookId}` | 리뷰 수정, 독서 상태 변경, AI 표지 저장 |
| 서재 | DELETE | `/user-books/{userBookId}` | 삭제 |
| 캘린더 | GET | `/calendars/monthly?yearMonth=`, `/calendars/daily?date=` | 캘린더 |
| 캘린더 | GET, POST | `/user-books/{userBookId}/calendars` | 책 상세의 기록, 기록 작성 |
| 캘린더 | PATCH, DELETE | `/calendars/{calendarId}` | 기록 수정, 삭제 |

- 실패 응답은 `{ status, code, message, fields }`이며, 화면은 서버의 한글 `message`를 그대로 보여 줍니다.
- 독서 상태를 바꾸면 읽기 시작일과 완독일은 백엔드가 규칙대로 채웁니다.

### 표지 생성 API: `POST /api/generate-cover` (Vite 개발 서버)

OpenAI `gpt-image-2`로 1024×1536 PNG를 만들어 base64로 돌려줍니다. 저장은 하지 않으며, 화면이 Data URL로 바꿔 백엔드의 `PATCH /user-books/{userBookId}`로 보냅니다.

- **헤더**: `Content-Type: application/json` (정확히 이 값만 허용)
- **본문** (20,000자 이하)
  - `title`, `content`: 필수, 공백 불가
  - `author`: 선택, 서버에서 200자로 자름 (비어 있으면 표지에 제목만 넣음)
  - `quality`: `low` / `medium` / `high`, 기본값 `medium`
- **성공**: `200` `{ "b64_json": "iVBORw0KGgo..." }`
- **실패**: `{ "error": "화면에 보여 줄 메시지" }`

| 상태 | 원인 |
| --- | --- |
| `400` | 잘못된 JSON, `title`/`content` 누락, 잘못된 `quality`, OpenAI 안전 필터 |
| `401`, `403` | OpenAI 키 또는 모델 권한 오류 |
| `405`, `413`, `415` | POST가 아님, 본문 20,000자 초과, JSON이 아님 |
| `429` | OpenAI 사용 한도 초과 |
| `502` | OpenAI 실패, 응답에 이미지 없음, 연결 오류·시간 초과(180초) |
| `503` | `OPEN_API_KEY` 미설정 |

```mermaid
sequenceDiagram
  actor U as 사용자
  participant R as React (BookDetail / App)
  participant V as Vite 서버
  participant O as OpenAI
  participant B as Spring 백엔드
  participant S as Supabase Storage

  U->>R: AI 표지 만들기 (품질 선택)
  R->>V: POST /api/generate-cover (title, author, content, quality)
  Note over V: .env의 OPEN_API_KEY 사용
  V->>O: POST /v1/images/generations
  O-->>V: b64_json
  V-->>R: b64_json
  R->>R: Data URL로 변환
  R->>B: PATCH /user-books/{id} (coverImageUrl = Data URL)
  B->>S: PNG 업로드
  B-->>R: 서재 항목 (coverImageUrl = 공개 HTTPS 주소)
  R-->>U: 상세, 서재, 메인, 캘린더에 표지 반영
```

## 참고

- 백엔드는 표지 PNG를 6 MiB, 2048×2048 픽셀까지 받습니다. 지금 표지(1024×1536)는 이 범위 안입니다.
