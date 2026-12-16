# Imagen de un servicio del build Gradle multi-proyecto. Uso:
#   docker build --build-arg SERVICE=ms-clientes -t mi-telco-ms-clientes backend
FROM eclipse-temurin:25-jdk AS build
ARG SERVICE
WORKDIR /app
COPY . .
# La caché de Gradle se conserva entre construcciones; las pruebas ya se ejecutan en el pipeline
RUN --mount=type=cache,target=/root/.gradle,sharing=locked \
    ./gradlew --no-daemon :${SERVICE}:bootJar -x test

FROM eclipse-temurin:25-jre
ARG SERVICE
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --no-create-home mitelco
WORKDIR /app
# bootJar genera el jar ejecutable; el "-plain.jar" no coincide con este patrón
COPY --from=build /app/${SERVICE}/build/libs/${SERVICE}-*-SNAPSHOT.jar app.jar
USER mitelco
ENTRYPOINT ["java", "-jar", "app.jar"]
