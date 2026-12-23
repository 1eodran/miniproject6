# RE: VIEW · 6차 미니프로젝트 (AWS CI/CD 배포)

KT AIVLE School AI 트랙 · 14조 꿈꾸던어른이되었조

5차에서 만든 독서 기록 서비스 **RE: VIEW**를 AWS에 자동으로 배포하고 운영하는 프로젝트입니다. `main` 브랜치에 코드가 병합되면 테스트와 빌드가 자동으로 실행되고, 담당자가 승인하면 배포됩니다.

[아키텍처](#아키텍처) · [배포 흐름](#배포-흐름) · [팀 구성 및 담당 업무](#팀-구성-및-담당-업무) · [테스트 결과](#테스트-결과) · [EKS 배포](#eks-배포-도전-과제) · [비용 절감](#비용-절감-추가-미션) · [트러블슈팅](#트러블슈팅) · [로컬 실행](#로컬-실행)

## 서비스 소개

읽은 책을 내 서재에 꽂고 리뷰와 독서 기록을 남기는 서비스입니다. 리뷰를 바탕으로 AI 표지를 만들 수 있습니다.

### 4·5차 미니프로젝트

| 문서 | 볼 수 있는 내용 |
| --- | --- |
| **[프론트엔드 README](frontend/README.md)** | [실행 화면](frontend/README.md#실행화면) · [주요 기능](frontend/README.md#주요-기능) · [화면 흐름](frontend/README.md#화면-흐름) |
| **[백엔드 README](backend/README.md)** | [API 명세](backend/README.md#api-명세) · [설계와 구현](backend/README.md#미션별-설계와-구현) · [5차 트러블슈팅](backend/README.md#트러블슈팅) · [ERD](backend/ERD.md) |

4·5차에서 개발한 화면과 API를 정리한 문서입니다. 6차에서는 이 서비스를 AWS에 배포했습니다.

## 아키텍처

![GitHub에서 CodePipeline을 거쳐 EC2에 배포되고, 사용자는 ALB를 통해 접속하는 구조](docs/architecture_preview.png)

원본: [`docs/architecture.drawio`](docs/architecture.drawio) · EKS 구조는 [EKS 배포](#eks-배포-도전-과제)에 따로 있습니다.

| 구분 | 사용 기술 |
| --- | --- |
| 프론트엔드 | React 19, Vite 8, MUI |
| 백엔드 | Java 17, Spring Boot 4.2, Spring Security, JPA, Flyway |
| 데이터 | RDS PostgreSQL, S3(AI 표지 이미지) |
| CI/CD | CodePipeline, CodeBuild, CodeDeploy |
| 운영 | EC2, nginx, ALB, Auto Scaling, Parameter Store, CloudWatch, SNS(승인 요청, CPU 경보 메일) |
| 도전 과제 | Docker, ECR, EKS |

## 배포 흐름

| 단계 | 하는 일 | 설정 파일 |
| --- | --- | --- |
| 1. Source | `main`에 병합되면 파이프라인이 자동으로 시작 | - |
| 2. Build | 프론트 lint, 백엔드 테스트, 양쪽 빌드. 하나라도 실패하면 중단 | [`buildspec.yml`](buildspec.yml) |
| 3. Approval | 담당자에게 이메일로 승인 요청. 승인해야 다음 단계로 진행 | - |
| 4. Deploy | EC2에 새 버전을 설치하고 헬스체크. 실패하면 이전 버전으로 자동 롤백 | [`appspec.yml`](appspec.yml) |

![Source, Build, Approval, Deploy 네 단계가 모두 성공한 파이프라인](docs/images/pipeline-success.png)

승인을 거절하면 파이프라인이 Approval에서 멈추고, 운영 중인 버전은 그대로 유지됩니다.

![Approval이 거절되어 멈추고 Deploy에는 이전 배포 기록이 남아 있는 파이프라인](docs/images/pipeline-rejected.png)

CodeDeploy는 EC2에서 아래 스크립트를 순서대로 실행합니다.

| 순서 | 스크립트 | 하는 일 |
| --- | --- | --- |
| ApplicationStop | [`stop.sh`](scripts/stop.sh) | 실행 중인 Spring Boot 종료 |
| AfterInstall | [`after_install.sh`](scripts/after_install.sh) | Parameter Store에서 `.env` 생성, nginx 설정 |
| ApplicationStart | [`start.sh`](scripts/start.sh) | Spring Boot 실행 |
| ValidateService | [`validate.sh`](scripts/validate.sh) | `/actuator/health`가 정상 응답할 때까지 확인 |

**설계 포인트**

- **같은 주소 사용:** nginx가 화면과 API를 한 주소로 제공해, 서버 주소가 바뀌어도 프론트를 수정할 필요 없음
- **비밀 값 분리:** DB 비밀번호와 API 키는 Parameter Store에 암호화해 보관
- **DB 접근 제한:** RDS는 EC2와 EKS에서 오는 접속만 허용

## 팀 구성 및 담당 업무

<table>
<tr><th nowrap>이름</th><th nowrap>역할</th><th>담당 업무</th></tr>
<tr><td nowrap>장표권</td><td nowrap>조장 · 타임키퍼<br>DB, 추가 미션</td><td>RDS 생성과 VPC 이전, S3 이미지 버킷 권한 설정<br>AWS 비용 산정과 절감안 비교</td></tr>
<tr><td nowrap>전소연</td><td nowrap>발표<br>배포 환경(A)</td><td>EC2 배포 환경과 배포 스크립트 구성</td></tr>
<tr><td nowrap>박선현</td><td nowrap>PPT 제작<br>파이프라인(B)</td><td>CodeBuild·CodeDeploy 파이프라인 구성, Parameter Store 연동<br>AI 표지 생성의 백엔드 이전과 S3 저장, Auto Scaling 그룹 배포 연결</td></tr>
<tr><td nowrap>권수현</td><td nowrap>서기<br>앱(C), 배포 환경(A)</td><td>GitHub 저장소 구성·관리, README 작성<br>VPC·EC2 환경과 배포 스크립트, ALB·Auto Scaling 그룹, 수동 승인 단계 구성<br>EKS 배포와 EC2 비교</td></tr>
<tr><td nowrap>김성우</td><td nowrap>검토<br>검증·운영(D)</td><td>헬스체크 API 추가, 배포 환경 기능 점검<br>부하 테스트, CloudWatch 알람·대시보드 구성<br>배포 실패·서버 종료 장애 재현과 복구 확인</td></tr>
</table>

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

| 확인한 상황 | 기대 결과 | 결과 |
| --- | --- | --- |
| CPU 부하 발생 | 담당자에게 경보 메일 발송 | 통과 |
| CPU 부하 발생 | 서버가 2대에서 최대 4대까지 늘어남 | 통과 (13:23 확장 시작, 13:32 2대 추가 완료) |
| CPU 부하 종료 | 서버가 다시 2대로 줄어듦 | 통과 |
| 새 버전 배포 | 배포 중인 서버만 ALB에서 빼고 교체 | 통과 (배포 중 응답 횟수를 잰 기록은 없음) |

| 설정 | 조건 | 동작 |
| --- | --- | --- |
| 알림 | 평균 CPU 70% 초과가 2분 연속 | SNS로 경보 메일 발송 |
| 확장 | 평균 CPU 50% 초과가 3분 연속 | 서버 추가 (최소 2대, 최대 4대) |

**부하 테스트 중 CloudWatch 대시보드:** CPU 사용률이 100%까지 오르자 정상 서버가 2대에서 4대로 늘었습니다.

![CPU 사용률, 정상 서버 수, 요청 수, 서버 대수 그래프](docs/images/load-test-dashboard.png)

**Auto Scaling 작업 기록:** CPU 경보로 목표 서버 수가 2대에서 4대로 바뀌었습니다.

![Auto Scaling 그룹 작업 기록](docs/images/scale-out-history.png)

**서버 대수 변화:** 부하가 끝난 뒤 다시 2대로 줄었습니다. 파란 선은 목표 대수, 주황 선은 실제 서비스 중인 대수입니다.

![서버가 2대에서 4대로 늘었다가 다시 2대로 줄어든 그래프](docs/images/server-count-2-4-2.png)

### 장애 상황 재현 (2026.12.23)

| 재현한 상황 | 기대 결과 | 결과 |
| --- | --- | --- |
| 실행되지 않는 버전 배포 | 이전 버전으로 자동 롤백 | 통과 (11:22 배포 실패, 11:26 롤백 완료) |
| 서버 2대 중 1대 강제 종료 | Auto Scaling이 새 서버를 만들어 2대 유지 | 통과 (11:43:57 종료 감지, 1초 뒤 새 서버 생성 시작) |

**배포 실패:** `start.sh`가 없는 파일(`wrong.jar`)을 실행하도록 바꿔 배포하자, 앱이 켜지지 않아 ValidateService 단계에서 실패했습니다.

![Unable to access jarfile wrong.jar 오류로 ValidateService가 실패한 배포 로그](docs/images/deploy-fail-log.png)

**자동 롤백:** 실패하고 약 4분 뒤 CodeDeploy가 이전 버전으로 복구했습니다. 코드도 원래대로 되돌렸습니다. ([PR #24](https://github.com/1eodran/miniproject6/pull/24))

![배포 실패 뒤 CodeDeploy 롤백이 성공한 배포 내역](docs/images/deploy-rollback.png)

**서버 종료 감지:** Auto Scaling이 종료된 서버를 서비스에서 빼고 새 서버를 만들기 시작했습니다.

![종료된 서버를 제외하고 새 서버를 만드는 Auto Scaling 작업 기록](docs/images/auto-healing-history.png)

**복구 후:** 새 서버(`i-06b62c71489dc63ee`)를 포함해 2대가 모두 정상 상태입니다.

![새 서버를 포함해 2대가 모두 Healthy인 대상 그룹](docs/images/auto-healing-healthy.png)

## EKS 배포 (도전 과제)

같은 앱을 컨테이너로도 배포해 EC2 방식과 비교했습니다. 실제 서비스는 EC2이고 EKS는 비교용이며, RDS와 S3는 함께 사용합니다. ([PR #16](https://github.com/1eodran/miniproject6/pull/16))

```mermaid
flowchart LR
    subgraph CICD["배포 (feat/eks에 커밋하면 자동 실행)"]
        direction LR
        G[GitHub] --> B[CodeBuild<br>이미지 빌드] --> E[ECR<br>이미지 저장]
    end
    subgraph RUN["서비스 운영"]
        direction LR
        U([사용자]) --> N[NLB] --> P["EKS Pod 2개<br>nginx + Spring Boot"]
        P --> R[(RDS)]
        P --> S[(S3)]
    end
    E -->|배포| P
```

![Source, Build, Deploy가 모두 성공한 EKS 파이프라인](docs/images/eks-pipeline.png)

로그인 문구를 바꿔 커밋하자 약 6분 뒤 EKS 주소의 화면에 반영됐습니다.

<img src="docs/images/eks-login.png" width="600" alt="로그인 화면에 'EKS 자동 배포 테스트' 문구가 반영된 모습">

| 구분 | EC2 | EKS |
| --- | --- | --- |
| 배포하는 것 | jar, 화면 파일 | 컨테이너 이미지 |
| 새 버전 교체 | CodeDeploy | 쿠버네티스 Deployment |
| 개수 유지 | Auto Scaling (서버 2~4대) | replicas (Pod 2개) |
| 접속 주소 | ALB | NLB |
| 수동 승인 | 있음 | 없음 |
| API 응답 시간 (30회 중앙값) | 41ms | 41ms |
| 비용 | 서버, ALB | 서버, NLB, 클러스터 요금 |

응답 시간은 한 사람이 순서대로 접속해 잰 값입니다. EKS는 배포 중 132회 접속에서 1회 응답이 없어 완전한 무중단은 아니었습니다.

**결론:** 응답 속도에 차이가 거의 없어, 이 서비스 규모에는 구성이 단순하고 클러스터 요금이 없는 EC2가 적합하다고 판단했습니다.

설정 파일: [`buildspec-eks.yml`](buildspec-eks.yml) · [`k8s/deploy.yaml`](k8s/deploy.yaml) · [`backend/Dockerfile`](backend/Dockerfile) · [`frontend/Dockerfile`](frontend/Dockerfile)

## 비용 절감 (추가 미션)

RDS를 Multi-AZ에서 Single-AZ로 바꾸면 한 달 예상 비용이 **30.7%** 줄어듭니다.

| 구분 | RDS | 전체 (월) |
| --- | --- | --- |
| 기존안 (Multi-AZ) | 61.00 USD | 71.35 USD |
| 절충안 (Single-AZ) | 39.12 USD | 49.47 USD |
| 절감액 | 21.88 USD | 21.88 USD |

- AWS 요금 계산기로 구한 예상 금액이며 실제 청구액이 아닙니다. (서울 리전, 온디맨드, 한 달 내내 가동, 세금 제외)
- EC2 1대, RDS, S3만 계산했습니다. ALB, Auto Scaling으로 늘어난 서버, EKS 비용은 포함하지 않았습니다.
- Single-AZ는 DB가 있는 가용 영역에 장애가 나면 자동으로 전환할 예비 DB가 없습니다.

## 트러블슈팅

### 1. 배포 환경에서 AI 표지가 생성되지 않음

- **원인:** 표지 생성 기능이 Vite 개발 서버에만 있어, 빌드된 화면을 nginx로 제공하는 배포 환경에는 없었습니다.
- **해결:** 생성 기능을 Spring Boot로 옮기고 이미지를 S3에 저장했습니다. ([PR #13](https://github.com/1eodran/miniproject6/pull/13))

### 2. EC2에 `.env` 파일이 없음

- **원인:** 비밀 값이 든 `.env`는 저장소에 올리지 않아 배포 파일에도 포함되지 않았습니다.
- **해결:** 배포할 때 Parameter Store에서 값을 받아 `.env`를 만들도록 했습니다. ([PR #9](https://github.com/1eodran/miniproject6/pull/9))

### 3. 헬스체크가 `401`로 실패함

- **원인:** Spring Security가 헬스체크 주소에도 로그인을 요구했습니다.
- **해결:** `/actuator/health`만 로그인 없이 접근하도록 허용했습니다. ([PR #7](https://github.com/1eodran/miniproject6/pull/7))

### 4. 빌드는 성공했지만 화면에서 오류가 발생함

- **원인:** 코드에서 삭제한 변수를 다른 곳에서 계속 쓰고 있었지만, 빌드는 없는 변수를 검사하지 않았습니다.
- **해결:** 변수를 복구하고 CodeBuild에 lint 검사를 추가해, 같은 실수가 있으면 배포 전에 멈추게 했습니다. ([d9974a7](https://github.com/1eodran/miniproject6/commit/d9974a7))

### 5. 승인 후 배포가 실패함

- **원인:** 부하 테스트가 끝나 서버를 줄이는 과정에서 배포 중이던 서버가 종료됐습니다.
- **해결:** 서버가 2대로 안정된 뒤 다시 배포했고, 부하 테스트와 배포를 동시에 하지 않기로 했습니다.

### 6. EKS에서 AI 표지가 저장되지 않음

- **원인:** EC2는 IAM 역할로 S3 권한을 받지만, EKS의 Pod에는 S3 권한이 없었습니다.
- **해결:** Pod Identity로 S3 권한을 연결했습니다.

## 로컬 실행

AWS 없이 내 PC에서 개발용으로 실행하는 방법입니다. EC2와 EKS에는 파이프라인이 배포하므로 이 과정이 필요 없습니다.

준비물: Java 17, Node.js 22, PostgreSQL

**1. `backend/.env` 만들기**

```dotenv
DB_URL=jdbc:postgresql://<호스트>:5432/<데이터베이스>
DB_USERNAME=<DB 사용자>
DB_PASSWORD=<DB 비밀번호>
JWT_SECRET=<Base64로 인코딩한 32바이트 이상의 키>
OPEN_API_KEY=<OpenAI API 키, AI 표지를 만들 때만 필요>
S3_BUCKET=<S3 버킷 이름, 표지를 저장할 때만 필요>
```

로컬에서 표지를 S3에 저장하려면 해당 버킷에 접근할 수 있는 AWS 자격 증명도 필요합니다.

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
├── k8s/            EKS 배포 설정
├── docs/           아키텍처 다이어그램, 화면 캡처
├── appspec.yml     CodeDeploy 설정
├── buildspec.yml   CodeBuild 설정 (EC2)
└── buildspec-eks.yml  CodeBuild 설정 (EKS)
```
