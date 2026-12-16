# 📚 Documentación — Mi Telco

Monorepo de un **portal de autogestión de clientes de una telco**: microfrontends en Angular 22, un BFF y microservicios
en Java 25 con arquitectura hexagonal, resiliencia, contratos OpenAPI, pruebas de contrato y CI/CD.

## Índice

| # | Documento | Para qué sirve |
|---|-----------|----------------|
| 01 | [Stack tecnológico](01-stack-tecnologico.md) | Versiones **verificadas** y compatibles entre sí, y por qué cada pieza |
| 02 | [El proyecto](02-proyecto.md) | Alcance funcional, servicios, endpoints, modelos y datos de ejemplo |
| 03 | [Arquitectura de la solución](03-arquitectura.md) | Microfrontends + BFF + microservicios, flujos y decisiones (ADRs) |
| 04 | [Arquitectura hexagonal](04-arquitectura-hexagonal.md) | Puertos y adaptadores aplicados a cada servicio Java, estructura de paquetes |
| 05 | [Guía Backend](05-backend.md) | Gradle, Spring Boot 4, RestClient, Resilience4j, ProblemDetail, OpenAPI |
| 06 | [Guía Frontend](06-frontend.md) | Angular 22, Native Federation, signals, control flow, pruebas con Vitest |
| 07 | [Contratos y calidad](07-contratos-y-calidad.md) | OpenAPI, pruebas de contrato (Spring Cloud Contract), pirámide de pruebas |
| 08 | [CI/CD y despliegue](08-ci-cd-y-despliegue.md) | docker-compose, GitHub Actions, ambientes staging/production, observabilidad, AWS |
| 09 | [Plan de trabajo](09-plan-de-trabajo.md) | Pasos en orden de prioridad, con checklist, riesgos y guion de demo |
| 10 | [Hallazgos del paso 0](10-hallazgos-paso-0.md) | Spike de versiones: qué funcionó, qué falló y cómo se resolvió |
| 11 | [GitFlow](11-gitflow.md) | Ramas, commits, versionado, PRs y cómo se conectan con los ambientes |
| 12 | [Especificación](12-especificacion.md) | **Fuente única de verdad**: negocio, datos semilla, contratos exactos, UI, pruebas y DoD |
| 13 | [Guía visual](13-guia-visual.md) | Tokens, tipografía, medidor segmentado y patrones de estado (obligatoria en frontend) |

## Orden de lectura sugerido

1. `02` → `03` (qué se construye y por qué).
2. `04` → `05` (backend: hexagonal y resiliencia).
3. `06` → `07` → `08` (frontend, calidad y pipeline).
4. `09` + `11` mientras se construye; `10` para entender las decisiones de versiones.
