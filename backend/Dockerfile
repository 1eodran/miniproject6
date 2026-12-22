# 1단계: 빌드 (JDK로 app.jar 만들기)
FROM public.ecr.aws/docker/library/eclipse-temurin:17-jdk AS build
WORKDIR /app

# 라이브러리 설정만 먼저 복사: 코드만 바뀌면 아래 다운로드를 다시 하지 않음
COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle
RUN ./gradlew dependencies --no-daemon > /dev/null

# 소스 복사 후 빌드 (테스트는 CodeBuild에서 따로 실행)
COPY src ./src
RUN ./gradlew bootJar --no-daemon

# 2단계: 실행 (JRE와 app.jar만 담아 이미지 크기를 줄임)
FROM public.ecr.aws/docker/library/eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar

# 관리자(root)가 아닌 사용자로 실행
USER 1000

EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
