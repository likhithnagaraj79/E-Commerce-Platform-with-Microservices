FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY pom.xml .
COPY src ./src
# Build assumes parent pom is available — use multi-module build from root in CI
# For standalone build: mvn package -DskipTests
COPY --from=maven:3.9.7-eclipse-temurin-21-alpine /usr/share/maven /usr/share/maven
ENV PATH="/usr/share/maven/bin:${PATH}"
RUN mvn package -DskipTests -pl . --no-transfer-progress

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/target/*.jar app.jar
RUN chown appuser:appgroup app.jar
USER appuser
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", \
            "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
