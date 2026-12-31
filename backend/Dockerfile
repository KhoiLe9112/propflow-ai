# syntax=docker/dockerfile:1

# Stage 1: Build with Maven + Eclipse Temurin 21
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app

# Cache Maven dependencies before copying source code
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline

COPY src ./src
RUN mvn -B -ntp -DskipTests clean package

# Stage 2: Minimal JRE 21 Alpine runtime (non-root)
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S propflow && adduser -S propflow -G propflow

COPY --from=builder /app/target/*.jar /app/app.jar
RUN chown propflow:propflow /app/app.jar

USER propflow
EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

HEALTHCHECK --interval=15s --timeout=5s --start-period=35s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/api/v1/health | grep -q '"status"' || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
