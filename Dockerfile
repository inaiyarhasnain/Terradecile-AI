FROM node:24-bookworm-slim AS ui
WORKDIR /build/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm test && npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src/ src/
COPY --from=ui /build/target/classes/static/ target/classes/static/
RUN mvn -B package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /build/target/terradecile-1.0.0.jar /app/TerraDecile.jar
USER 10001:10001
ENV BIND_ADDRESS=0.0.0.0 SPRING_PROFILES_ACTIVE=prod
EXPOSE 3000
ENTRYPOINT ["java","-jar","/app/TerraDecile.jar"]
