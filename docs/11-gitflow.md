# 12 · GitFlow: cómo subir cambios

Repositorio: **`github.com/Jaiderin123/mi-telco`** (público).

## 1. Ramas

```mermaid
gitGraph
    commit id: "docs"
    branch develop
    checkout develop
    branch feature/ms-clientes
    checkout feature/ms-clientes
    commit id: "feat(ms-clientes)"
    checkout develop
    merge feature/ms-clientes tag: "→ staging"
    branch release/0.1.0
    checkout release/0.1.0
    commit id: "chore: versión 0.1.0"
    checkout main
    merge release/0.1.0 tag: "v0.1.0 → production"
    checkout develop
    merge release/0.1.0
    checkout main
    branch hotfix/0.1.1
    commit id: "fix: timeout"
    checkout main
    merge hotfix/0.1.1 tag: "v0.1.1"
    checkout develop
    merge hotfix/0.1.1
```

| Rama | Vive | Sale de | Entra a | Para qué | Ambiente |
|---|---|---|---|---|---|
| `main` | Siempre | — | — | Código **en producción**. Cada merge lleva tag `vX.Y.Z` | **production** |
| `develop` | Siempre | `main` | — | Integración de lo terminado | **staging** |
| `feature/<nombre>` | Temporal | `develop` | `develop` (PR) | Una funcionalidad o paso del plan | — (solo CI) |
| `release/<x.y.z>` | Temporal | `develop` | `main` **y** `develop` | Congelar y preparar una versión | staging |
| `hotfix/<x.y.z>` | Temporal | `main` | `main` **y** `develop` | Corregir urgente algo de producción | production |

**Nombres de feature para este proyecto** (uno por paso de [09](09-plan-de-trabajo.md)):
`feature/ms-clientes`, `feature/ms-lineas`, `feature/bff-consumo`, `feature/contrato-clientes`, `feature/shell`,
`feature/mf-consumo`, `feature/docker-compose`, `feature/ci-cd`.

## 2. Commits: Conventional Commits

```
<tipo>(<ámbito>): <descripción en imperativo, minúsculas>
```

| Tipo | Cuándo | Ejemplo |
|---|---|---|
| `feat` | Funcionalidad nueva | `feat(bff-consumo): agregar fallback cuando ms-lineas no responde` |
| `fix` | Corrección | `fix(bff-consumo): fijar spring-cloud-test-support para stub runner` |
| `test` | Solo pruebas | `test(mf-consumo): probar aviso de consumo no disponible` |
| `docs` | Documentación | `docs: agregar guía de gitflow` |
| `build` | Gradle, npm, Docker | `build(backend): configurar build multi-proyecto gradle` |
| `ci` | Pipeline | `ci: publicar imágenes en ghcr` |
| `refactor` | Cambio sin alterar comportamiento | `refactor(ms-clientes): mover repositorio a adaptador de salida` |
| `chore` | Mantenimiento | `chore: preparar release 0.1.0` |

Reglas: commits **pequeños y atómicos** (un cambio lógico por commit), en español, sin "WIP" en ramas que van a PR.
Cambio incompatible → `feat!:` o pie `BREAKING CHANGE:` (implica subir versión **mayor**).

## 3. Versionado semántico (SemVer)

`MAYOR.MENOR.PARCHE` → `1.4.2`

- **MAYOR**: rompe el contrato (p. ej. renombrar un campo del BFF).
- **MENOR**: funcionalidad nueva compatible.
- **PARCHE**: corrección compatible.

> Relación con las pruebas de contrato: si `contractTest` falla, estás a punto de publicar un cambio **MAYOR** sin querer.

## 4. Flujo día a día (feature)

```bash
# 1. Partir de develop actualizado
git switch develop && git pull
git switch -c feature/ms-clientes

# 2. Trabajar con commits pequeños
git add backend/ms-clientes
git commit -m "feat(ms-clientes): exponer GET /clientes/{id}"

# 3. Antes del PR: traer lo último de develop y verificar en local
git fetch origin && git rebase origin/develop
./gradlew build            # (desde backend/) o ng test --watch=false

# 4. Subir y abrir PR hacia develop
git push -u origin feature/ms-clientes
gh pr create --base develop --title "feat(ms-clientes): exponer GET /clientes/{id}" --body "Qué, por qué y cómo probarlo"

# 5. Cuando el CI está verde → merge (squash) y borrar la rama
gh pr merge --squash --delete-branch
```

> **¿Rebase o merge?** En tu rama `feature/*` (solo tuya) usa `rebase` para mantener el historial lineal. **Nunca** hagas
> rebase de `main` o `develop` (son compartidas): ahí solo entran merges por PR.

## 5. Release (de staging a producción)

```bash
git switch develop && git pull
git switch -c release/0.1.0
# solo ajustes de versión, notas y correcciones menores
git push -u origin release/0.1.0
gh pr create --base main --title "release: 0.1.0"

# tras el merge en main:
git switch main && git pull
git tag -a v0.1.0 -m "v0.1.0: ms-clientes, ms-lineas y bff-consumo"
git push origin v0.1.0          # ← dispara el deploy a production (requiere aprobación)

# volver a sincronizar develop con main
git switch develop && git merge --no-ff main && git push
```

## 6. Hotfix (algo se rompió en producción)

```bash
git switch main && git pull
git switch -c hotfix/0.1.1
git commit -m "fix(bff-consumo): corregir timeout de ms-lineas"
gh pr create --base main --title "hotfix: 0.1.1"
# tras el merge: tag v0.1.1 en main y merge de main → develop (igual que en el release)
```

## 7. Pull Requests

**Plantilla de descripción:**

```markdown
## Qué cambia
## Por qué
## Cómo probarlo
- [ ] `./gradlew build` / `ng test --watch=false`
- [ ] Probado manualmente: …
## Riesgos / dependencias
```

**Antes de pedir revisión:** CI verde · checklist de code review de [07 §4](07-contratos-y-calidad.md) · sin secretos ·
docs actualizados si cambió un contrato o un puerto.

## 8. Cómo se conecta con el pipeline (ver [08](08-ci-cd-y-despliegue.md))

| Evento | Qué corre |
|---|---|
| PR hacia `develop` o `main` | **CI**: build + pruebas backend (incluye contratos) + pruebas frontend |
| Push/merge a `develop` | CI → imágenes en GHCR con tag `develop` → **deploy a staging** + smoke tests |
| Tag `v*` en `main` | CI → imágenes con tag `vX.Y.Z` → **deploy a production** (con **aprobación manual**) + smoke tests |

**Protección de ramas** (`main` y `develop`): no se permite push directo, PR obligatorio, CI en verde obligatorio.

## 9. GitFlow vs alternativas

| Modelo | Idea | Cuándo conviene |
|---|---|---|
| **GitFlow** | `main` + `develop` + ramas de release/hotfix | Releases planificados por versión; varios ambientes; equipos que entregan por módulos |
| **GitHub Flow** | Solo `main` + ramas cortas; cada merge se despliega | Despliegue continuo, equipos pequeños |
| **Trunk-based** | Todos integran a `main` varias veces al día, con *feature flags* | Equipos maduros con mucha automatización |

> **Por qué GitFlow aquí:** separa claramente staging (`develop`) de producción (`main` + tags) y encaja con entregas por
> módulo. Con despliegue continuo maduro convendría trunk-based con feature flags para evitar ramas largas.
