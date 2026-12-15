# DevOps, Cloudflare Pages y CI/CD (`anami-masoterapia`)

## 1. Tooling, Lockfile y Registro Privado (`.npmrc`)

- **Gestor de paquetes oficial:** **`yarn`** (`yarn.lock` como única fuente de verdad; `package-lock.json` eliminado). **Prohibido** mezclar `npm` o `pnpm`.
- **Registro privado (`@ikedadev/sdk`):** `.npmrc` configura `@ikedadev:registry=https://npm.pkg.github.com` con `//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}`.
  - En local y en Cloudflare Pages se debe definir `GITHUB_TOKEN` (PAT con scope `read:packages`) para ejecutar `yarn install`.
- **Versión de Node:** Node `20+`.

## 2. Despliegue Objetivo: Cloudflare Pages (SSG 100% Estático)

- **Comando de build:** `yarn build` (Astro `output: "static"` → carpeta de salida `dist/`).
- **Variables de entorno en Cloudflare Pages (Build):**
  - `GITHUB_TOKEN` (secreto): autenticación para instalar `@ikedadev/sdk` vía `.npmrc`.
  - `IKEDA_API_URL` (privada build-time): URL base HTTPS de `ikeda-monolith`.
  - `IKEDA_API_KEY` (secreto build-time): API Key de solo lectura (`catalog:read`, `content:sections:read`, `content:blog:read`).
  - `PUBLIC_API_URL` (pública): URL base de `anami-backend` para `AnamiCalendar` (ej. `https://api-qa.temucomasajes.cl/v1` o `https://api.temucomasajes.cl/v1`).
  - `PUBLIC_GA_ID` (pública): ID de Google Analytics 4.
- **Comportamiento ante fallos en build:**
  - En producción (`import.meta.env.PROD`), si `IKEDA_API_URL` e `IKEDA_API_KEY` están configuradas y `ikeda-monolith` falla, `src/lib/ikeda.ts` **aborta el build con error explícito** para evitar publicar una landing vacía.
  - En desarrollo local sin `IKEDA_API_KEY`, compila usando los fallbacks de `src/utils/data.ts` y los Markdown locales de `src/content/blog/`.

## 3. Flujo Docker / GitOps Legado (`Dockerfile` y `.github/workflows/build.yml`)

- `Dockerfile` (multi-stage `node:20-alpine` → `nginx:alpine`) y `.github/workflows/build.yml` (push `ikedaharket/anami-frontend:<sha_short>` en `linux/arm64` + actualización de `IkedaDev/ikedadev-infra`) permanecen en el repositorio como soporte legado mientras se completa el cutover a Cloudflare Pages.
- Si se utiliza Docker para compilar la nueva arquitectura, propagar `GITHUB_TOKEN`, `IKEDA_API_URL` e `IKEDA_API_KEY` como build secrets/args sin dejarlos en la capa final de Nginx.
