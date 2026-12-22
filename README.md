# RE: VIEW · 6차 미니프로젝트 (AWS CI/CD 배포)

KT AIVLE School AI 트랙 · 14조 꿈꾸던어른이되었조

5차에서 만든 독서 기록 서비스 **RE: VIEW**를 AWS에 자동으로 배포하고 운영하는 프로젝트입니다. `main` 브랜치에 코드가 병합되면 테스트, 빌드, 배포가 이어서 실행됩니다.

[아키텍처](#아키텍처) · [배포 흐름](#배포-흐름) · [역할과 한 일](#역할과-한-일) · [테스트 결과](#테스트-결과) · [트러블슈팅](#트러블슈팅) · [로컬 실행](#로컬-실행)

## 서비스 소개

읽은 책을 내 서재에 꽂고 리뷰와 독서 기록을 남기는 서비스입니다. 리뷰를 바탕으로 AI 표지를 만들 수 있습니다.

### 화면과 기능 자세히 보기

| 문서 | 볼 수 있는 내용 |
| --- | --- |
| **[프론트엔드 README](frontend/README.md)** | [실행 화면](frontend/README.md#실행화면) · [주요 기능](frontend/README.md#주요-기능) · [화면 흐름](frontend/README.md#화면-흐름) |
| **[백엔드 README](backend/README.md)** | [API 명세](backend/README.md#api-명세) · [설계와 구현](backend/README.md#미션별-설계와-구현) · [5차 트러블슈팅](backend/README.md#트러블슈팅) · [ERD](backend/ERD.md) |

두 문서는 5차 기준입니다. 6차에서 바뀐 배포 구조는 아래 [아키텍처](#아키텍처)에 있습니다.

## 아키텍처

![GitHub에서 CodePipeline을 거쳐 EC2에 배포되고, 사용자는 ALB를 통해 접속하는 구조](docs/architecture_preview.png)

원본: [`docs/architecture.drawio`](docs/architecture.drawio)

| 구분 | 사용 기술 |
| --- | --- |
| 프론트엔드 | React 19, Vite 8, MUI |
| 백엔드 | Java 17, Spring Boot 4.2, Spring Security, JPA, Flyway |
| 데이터 | RDS PostgreSQL, S3(AI 표지 이미지) |
| CI/CD | CodePipeline, CodeBuild, CodeDeploy |
| 운영 | EC2, nginx, ALB, Auto Scaling, Parameter Store, SNS |

## 배포 흐름

| 단계 | 하는 일 | 설정 파일 |
| --- | --- | --- |
| 1. Source | `main`에 병합되면 파이프라인이 자동으로 시작 | - |
| 2. Build | 프론트 lint, 백엔드 테스트, 양쪽 빌드. 하나라도 실패하면 중단 | [`buildspec.yml`](buildspec.yml) |
| 3. Deploy | EC2에 새 버전을 설치하고 헬스체크. 실패하면 이전 버전으로 자동 롤백 | [`appspec.yml`](appspec.yml) |

CodeDeploy는 EC2에서 아래 스크립트를 순서대로 실행합니다.

| 순서 | 스크립트 | 하는 일 |
| --- | --- | --- |
| ApplicationStop | [`stop.sh`](scripts/stop.sh) | 실행 중인 Spring Boot 종료 |
| AfterInstall | [`after_install.sh`](scripts/after_install.sh) | Parameter Store에서 `.env` 생성, nginx 설정 |
| ApplicationStart | [`start.sh`](scripts/start.sh) | Spring Boot 실행 |
| ValidateService | [`validate.sh`](scripts/validate.sh) | `/actuator/health`가 정상 응답할 때까지 확인 |

**설계할 때 정한 것**

- nginx가 React 화면을 제공하고 `/api` 요청만 Spring Boot로 넘깁니다. 화면과 API의 주소가 같아 서버 주소가 바뀌어도 프론트를 다시 고칠 필요가 없습니다.
- DB 비밀번호와 API 키는 저장소에 두지 않고 Parameter Store에 암호화해 보관합니다.
- RDS는 EC2 보안 그룹에서 오는 접속만 허용합니다.

## 역할과 한 일

| 이름 | 역할 | 한 일 |
| --- | --- | --- |
| 장표권 | 조장, 타임키퍼, DB, 추가 미션 | |
| 전소연 | 발표, 배포 환경(A) | |
| 박선현 | PPT 제작, 파이프라인(B) | |
| 권수현 | 서기, 앱(C), 배포 환경(A) | |
| 김성우 | 검토, 검증·운영(D) | |

## 테스트 결과

### 기능과 배포 (2026.12.21, 배포 환경)

| 구분 | 확인한 상황 | 기대 결과 | 결과 |
| --- | --- | --- | --- |
| 정상 | 화면 문구를 바꿔 `main`에 병합 | 사이트에 자동 반영 | 통과 |
| 정상 | 앱과 RDS 헬스체크 | `200 UP` | 통과 |
| 정상 | 회원가입, 로그인 | `201`, `200` | 통과 |
| 정상 | 서재 목록·등록·상세·수정·삭제 | 요청한 내용 반영 | 통과 |
| 정상 | AI 표지 생성 후 새로고침 | S3에 저장된 표지 유지 | 통과 |
| 오류 | 이미 있는 계정으로 회원가입 | `409` | 통과 |
| 오류 | 로그인하지 않고 API 요청 | `401` | 통과 |
| 오류 | 외부에서 8080 포트로 직접 접속 | 접속 차단 | 통과 |
| 경계 | `/mypage` 등 하위 주소로 바로 접속 | 화면 표시 | 통과 |
| 경계 | 없는 책 주소로 접속 | 안내 문구 표시 | **개선 필요** (안내 없이 목록 표시) |

### 확장성과 무중단 배포 (2026.12.22)

<!-- TODO: 테스트가 끝나면 결과를 채우고 이 줄을 지우기 -->

| 확인한 상황 | 기대 결과 | 결과 |
| --- | --- | --- |
| CPU 부하 발생 | 서버가 2대에서 최대 4대까지 늘어남 | 확인 중 |
| CPU 부하 종료 | 서버가 다시 2대로 줄어듦 | 확인 중 |
| 새 버전 배포 중 계속 접속 | 끊김 없이 `200` 응답 | 확인 중 |

## 트러블슈팅

### 1. 배포하면 AI 표지를 만들 수 없었다

- **원인:** 표지 생성 기능이 Vite 개발 서버에만 있어, 빌드된 화면을 nginx로 제공하는 배포 환경에는 없었습니다.
- **해결:** 생성 기능을 Spring Boot로 옮기고 이미지를 S3에 저장했습니다. ([PR #13](https://github.com/1eodran/miniproject6/pull/13))

### 2. EC2에 `.env`가 없었다

- **원인:** 비밀 값이 든 `.env`는 저장소에 올리지 않아 배포 파일에도 포함되지 않았습니다.
- **해결:** 배포할 때 Parameter Store에서 값을 받아 `.env`를 만들도록 했습니다. ([PR #9](https://github.com/1eodran/miniproject6/pull/9))

### 3. 헬스체크가 `401`을 반환했다

- **원인:** Spring Security가 헬스체크 주소에도 로그인을 요구했습니다.
- **해결:** `/actuator/health`만 로그인 없이 접근하도록 허용했습니다. ([PR #7](https://github.com/1eodran/miniproject6/pull/7))

### 4. 빌드는 성공했는데 화면에서 오류가 났다

- **원인:** 코드에서 삭제한 변수를 다른 곳에서 계속 쓰고 있었지만, 빌드는 없는 변수를 검사하지 않았습니다.
- **해결:** 변수를 복구하고 CodeBuild에 lint 검사를 추가해, 같은 실수가 있으면 배포 전에 멈추게 했습니다. ([d9974a7](https://github.com/1eodran/miniproject6/commit/d9974a7))

## 로컬 실행

Java 17, Node.js 22, PostgreSQL이 필요합니다.

**1. `backend/.env` 만들기**

```dotenv
DB_URL=jdbc:postgresql://<호스트>:5432/<데이터베이스>
DB_USERNAME=<DB 사용자>
DB_PASSWORD=<DB 비밀번호>
JWT_SECRET=<Base64로 인코딩한 32바이트 이상의 키>
OPEN_API_KEY=<OpenAI API 키, AI 표지를 만들 때만 필요>
S3_BUCKET=<S3 버킷 이름, 표지를 저장할 때만 필요>
```

로컬에서 표지를 S3에 저장하려면 해당 버킷에 접근할 수 있는 AWS 자격 증명도 필요합니다. EC2에서는 IAM 역할을 사용합니다.

**2. 백엔드 실행** (Windows는 `.\gradlew.bat bootRun`)

```bash
cd backend
./gradlew bootRun
```

**3. 프론트엔드 실행** (새 터미널)

```bash
cd frontend
npm ci
npm run dev
```

브라우저에서 `http://localhost:5173`을 엽니다.

## 폴더 구조

```text
├── backend/        Spring Boot API
├── frontend/       React 화면
├── scripts/        CodeDeploy 배포 스크립트
├── docs/           아키텍처 다이어그램
├── appspec.yml     CodeDeploy 설정
└── buildspec.yml   CodeBuild 설정
```
