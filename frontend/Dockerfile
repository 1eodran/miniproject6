# 1단계: 빌드 (Node.js로 React 화면 만들기)
FROM public.ecr.aws/docker/library/node:22-alpine AS build
WORKDIR /app

# 라이브러리 목록만 먼저 복사: 코드만 바뀌면 npm ci를 다시 하지 않음
COPY package.json package-lock.json ./
RUN npm ci

# 소스 복사 후 빌드 (API 주소는 buildspec.yml과 같은 상대 경로)
COPY . .
ENV VITE_API_URL=/api/v1
RUN npm run build

# 2단계: 실행 (nginx와 완성된 화면 파일만 담음)
FROM public.ecr.aws/docker/library/nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
