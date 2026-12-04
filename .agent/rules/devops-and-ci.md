# DevOps, Docker y Flujo GitOps (`anami-masoterapia`)

## 1. Tooling y Lockfile

- **Gestor de paquetes oficial:** **`yarn`**.
- **Regla estricta de lockfile:** Usar siempre `yarn` (`yarn install --frozen-lockfile`, `yarn add`, `yarn build`). **Prohibido** ejecutar `npm install` o `pnpm install` y mezclar lockfiles.
  - Nota del estado actual: existe un `package-lock.json` legado en la raíz junto a `yarn.lock`; `Dockerfile` usa exclusivamente `yarn.lock` (`RUN yarn install --frozen-lockfile`). No actualizar `package-lock.json`.
- **Versión de Node en build:** `node:20-alpine` (definida en `Dockerfile`).

## 2. Docker Multi-Stage y Precauciones de Build

- **Arquitectura del `Dockerfile`:**
  1. **Etapa `builder` (`node:20-alpine`):**
     - Copia `package.json` y `yarn.lock`, ejecuta `yarn install --frozen-lockfile`.
     - Copia el código fuente (respetando `.dockerignore`).
     - Recibe `ARG PUBLIC_API_URL` y `ARG PUBLIC_GA_ID`, los expone como `ENV` y ejecuta `yarn build` (genera `/app/dist`).
  2. **Etapa `runtime` (`nginx:alpine`):**
     - Copia `/app/dist` a `/usr/share/nginx/html`.
     - Genera `/etc/nginx/conf.d/default.conf` escuchando en el puerto `80` con `try_files $uri $uri/ /index.html;`.
- **Desarrollo local con Compose:** `docker-compose.yml` construye el `Dockerfile` y expone el contenedor `anami-masoterapia` en `localhost:8080` (`8080:80`).
- **Precaución crítica con llamadas a la API en build time:**
  - `src/pages/index.astro` hace `fetch(`${PUBLIC_API_URL}/services`)` **durante `yarn build`**.
  - Si `PUBLIC_API_URL` no está definida en build o el backend no responde, el `catch` captura el error y el sitio se compila con `services = []` (sección de servicios vacía) **sin fallar el build**.
  - Al depurar despliegues o builds locales, verificar siempre que `PUBLIC_API_URL` apunte a una instancia accesible del backend antes de ejecutar `yarn build`.

## 3. Flujo CI/CD GitOps (`.github/workflows/build.yml`)

- **Disparadores:** `push` a las ramas `develop` (QA) y `main` (Producción).
- **Imagen Docker:** `ikedaharket/anami-frontend:<sha_short>`, compilada con QEMU + Buildx para plataforma **`linux/arm64`**.
- **Tagging:** Short SHA de Git (`git rev-parse --short HEAD`).
- **Mapeo por rama:**

| Rama | Ambiente | `PUBLIC_API_URL` inyectada en build | Manifiesto actualizado en `IkedaDev/ikedadev-infra` |
| :--- | :--- | :--- | :--- |
| `develop` | QA | `https://api-qa.temucomasajes.cl/v1` | `tenants/anami/qa/frontend/deployment.yaml` |
| `main` | Producción | `https://api.temucomasajes.cl/v1` | `tenants/anami/prod/frontend/deployment.yaml` |

- **Actualización GitOps:** El job clona `https://github.com/IkedaDev/ikedadev-infra`, reemplaza la etiqueta de imagen en `deployment.yaml` con `sed`, hace commit como `IkedaDev Bot <bot@ikedadev.com>` y hace `git push`.
- **Secretos requeridos en GitHub Actions:**
  - `DOCKER_USER` y `DOCKER_TOKEN` (push a Docker Hub).
  - `PUBLIC_GA_ID` (Google Analytics 4, inyectado como `build-arg`).
  - `INFRA_REPO_TOKEN` (PAT/token con permiso de escritura sobre `IkedaDev/ikedadev-infra`).
