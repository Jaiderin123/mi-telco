# Mi Telco — práctica Full Stack (Angular 22 + Java 25)

Portal de autogestión de clientes de una telco con **microfrontends (Native Federation)**, **BFF** y
**microservicios** con **arquitectura hexagonal**, resiliencia (**Resilience4j**), **OpenAPI** y **pruebas de contrato**.

📚 Toda la documentación está en [`docs/`](docs/README.md).

> Estado: documentación y spike de versiones listos; implementación en curso (ver [plan de trabajo](docs/09-plan-de-trabajo.md)).

## Ejecutar el entorno completo (Docker)

Requiere Docker con Compose. Opcional: copiar `.env.example` a `.env` para personalizar la configuración.

```bash
docker compose up --build -d            # construye y levanta los 5 servicios
./scripts/smoke-test.sh                 # pruebas de humo del entorno levantado
docker compose down                     # detiene y elimina los contenedores
```

| Servicio | URL |
|---|---|
| Portal (shell) | http://localhost:4200 |
| Microfrontend `mf-consumo` | http://localhost:4201 |
| `bff-consumo` (Swagger UI en `/swagger-ui.html`) | http://localhost:8081 |
| `ms-clientes` / `ms-lineas` | http://localhost:9001 / http://localhost:9002 |

Para ver la degradación: `docker compose stop ms-lineas` y recargar `/consumo` (aviso de consumo no disponible).

## Cómo contribuir

Flujo **GitFlow** con Conventional Commits: ver [docs/11-gitflow.md](docs/11-gitflow.md).
`develop` → staging · `main` + tags `vX.Y.Z` → producción.
