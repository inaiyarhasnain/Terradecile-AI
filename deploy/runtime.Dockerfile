FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY terradecile-1.0.0.jar /app/TerraDecile.jar
USER 10001:10001
ENV BIND_ADDRESS=0.0.0.0
EXPOSE 3000
ENTRYPOINT ["java","-jar","/app/TerraDecile.jar"]
