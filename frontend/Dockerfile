# Imagen de un microfrontend servido con nginx. Uso (contexto = frontend/):
#   docker build --build-arg APP=shell -f frontend/Dockerfile -t mi-telco-shell frontend
FROM node:24-alpine AS build
ARG APP
# URL del BFF que usará el navegador (solo mf-consumo la usa) y URL pública del remote (solo la usa el shell)
ARG BFF_CONSUMO_URL=http://localhost:8081
ARG MF_CONSUMO_URL=http://localhost:4201
WORKDIR /app/${APP}
COPY ${APP}/package.json ${APP}/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY ${APP}/ ./
RUN if [ "${APP}" = "mf-consumo" ]; then \
      sed -i "s|http://localhost:8081|${BFF_CONSUMO_URL}|" src/environments/environment.ts; \
    fi \
    && if [ "${APP}" = "shell" ]; then \
      printf '{ "mf-consumo": "%s/remoteEntry.json" }\n' "${MF_CONSUMO_URL}" > public/federation.manifest.json; \
    fi \
    && npx ng build

FROM nginx:1.29-alpine
ARG APP
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/${APP}/dist/${APP}/browser /usr/share/nginx/html
EXPOSE 80
