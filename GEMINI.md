# `anami-masoterapia` — Memoria Persistente del Proyecto

> **Regla de oro:** Este archivo refleja el estado real del repositorio. Ante cualquier duda, verificar contra el código fuente antes de asumir cambios no implementados.

## 1. Identidad y Propósito

- **Producto:** Sitio web público oficial de **Anami Masoterapia** (`https://temucomasajes.cl`), negocio de masoterapia profesional en Temuco y Padre las Casas, Chile.
- **Stack actual:** Astro `^5.16.3` + React `^19.2.1` (`@astrojs/react`) + TypeScript (`astro/tsconfigs/strict`) + `@ikedadev/sdk` `^0.1.0` + sistema de diseño SCSS internalizado en `src/styles/` + `sass-embedded` `^1.99.0` + `@astrojs/sitemap`.
- **Modo de renderizado actual:** **100% Estático (`static` / SSG)** — `astro.config.mjs` no declara `output` ni adaptador SSR (`build.inlineStylesheets: "auto"`). Objetivo de despliegue: **Cloudflare Pages** (conservando `Dockerfile` / `nginx:alpine` como legado).

## 2. Frontera de Responsabilidades

- **SÍ vive aquí:**
  - Sitio público SEO-first (landing, secciones editoriales, metadatos Open Graph / Twitter / JSON-LD con ambas direcciones oficiales en `SeoHead.astro`, sitemap automático y `robots.txt`).
  - Diseño editorial basado en el sistema de diseño SCSS/BEM `.an-*` internalizado en `src/styles/`.
  - Lectura en **build-time** desde `ikeda-monolith` vía `@ikedadev/sdk` (`src/lib/ikeda.ts`): catálogo de servicios, secciones dinámicas (`site_sections`: `hero`, `bio`, `hotel`, `cta`, `contact`) y blog fusionado con `src/content/blog/`.
  - Vista pública de disponibilidad (`AnamiCalendar` en `/agenda`) consumiendo `GET ${PUBLIC_API_URL}/appointments/availability` de `anami-backend` (solo lectura + redirección a WhatsApp).
- **NO vive aquí:**
  - Lógica financiera (`anamiShare`/`hotelShare`), reglas de cobro/comisiones, autenticación de la masoterapeuta ni panel administrativo (pertenecen a `anami-backend` y al Portal SaaS de `ikedadev-platform`).
- **Consumo de datos actual:**
  - **Catálogo (`/`):** `getActiveServices()` en `src/lib/ikeda.ts` (`ikeda.catalog.searchItems`, `item_type = SERVICE`, `is_active = true`).
  - **Secciones (`/`):** `getPublishedSections()` en `src/lib/ikeda.ts` (1 llamada `ikeda.content.listSections({ status: 'PUBLISHED' })`) con fallback por campo hacia `src/utils/data.ts`.
  - **Blog (`/blog` y `/blog/[...slug]`):** `getMergedBlogPosts()` fusiona `ikeda.content.listArticles({ status: 'PUBLISHED' })` con Markdown local en `src/content/blog/` (gana `content-api` en caso de `slug` duplicado; los locales siguen vivos para evitar `404` en Google).
  - **Agenda (`/agenda`):** Isla React `client:only="react"` (`AnamiCalendar.jsx`) → `ApiAppointmentRepository` → `GET ${PUBLIC_API_URL}/appointments/availability?date=YYYY-MM-DD&durationMinutes=40` (sin auth; deriva bloques ocupados desde `availableSlots` + botón WhatsApp).

## 3. Mapa del Repositorio (`src/`)

```text
src/
├── pages/
│   ├── index.astro              # Landing SSG (getActiveServices + getPublishedSections)
│   ├── agenda.astro             # Wrapper de /agenda + isla AnamiCalendar
│   └── blog/
│       ├── index.astro          # Listado fusionado (getMergedBlogPosts)
│       └── [...slug].astro      # Artículo individual (content_html con set:html o Markdown local)
├── lib/
│   └── ikeda.ts                 # Cliente único build-time (@ikedadev/sdk -> ikeda-monolith)
├── layouts/
│   └── HomeLayout.astro         # Shell HTML, main.scss, global.css, Navbar, Footer, WA
├── components/
│   ├── SeoHead.astro            # Meta tags, OG/Twitter, canonical, noindex, JSON-LD (2 direcciones)
│   ├── GoogleAnalitycs.astro    # Script GA4 (usa PUBLIC_GA_ID)
│   └── home/                    # Navbar, Hero, Bio, ServiceGrid, HotelSection, CtaCard, ContactSection, BlogCard, Footer, WhatsappButton
├── content/
│   ├── config.ts                # Esquema Zod de la colección 'blog'
│   └── blog/*.md                # 7 posts Markdown locales (respaldo SEO durante migración)
├── presentation/components/Calendar/
│   ├── AnamiCalendar.jsx        # Única isla React (client:only="react", disponibilidad + WA)
│   └── AnamiCalendar.css        # Estilos desktop grid + vista móvil
├── core/api/client.ts           # Cliente GET público del navegador (PUBLIC_API_URL)
├── domain/                      # models/ (Appointment, FeatureHotel) + repositories/
├── infrastructure/repositories/ # ApiAppointmentRepository.ts (GET /appointments/availability)
├── styles/                      # main.scss, global.css, abstracts/, base/, layout/, components/
└── utils/data.ts                # Fallbacks de las 5 secciones (hero, bio, hotel, cta, contact)
```

## 4. Integraciones y Variables de Entorno

> Documentadas en `.env.example`. **Regla P0:** Las variables sin prefijo `PUBLIC_` corren exclusivamente en build-time (Cloudflare Pages / Node) y **nunca** se exponen al navegador.

| Variable | Ámbito | Dónde se usa | Notas |
| :--- | :--- | :--- | :--- |
| `IKEDA_API_URL` | **Privada (Build-time)** | `src/lib/ikeda.ts` | URL base HTTPS de `ikeda-monolith` (sin `/` final). |
| `IKEDA_API_KEY` | **Privada (Build-time)** | `src/lib/ikeda.ts` | Header `X-Api-Key` (solo lectura: `catalog:read`, `content:sections:read`, `content:blog:read`). En `PROD` falla el build si la API falla; sin credenciales locales usa fallbacks. |
| `PUBLIC_API_URL` | Pública (Navegador) | `src/core/api/client.ts` | URL base de `anami-backend` (fallback local `http://localhost:3000/v1`). |
| `PUBLIC_GA_ID` | Pública (Navegador) | `src/components/GoogleAnalitycs.astro` | ID de Google Analytics 4. |
| `GITHUB_TOKEN` | Build / CI (`.npmrc`) | `.npmrc` | Token con `read:packages` para instalar `@ikedadev/sdk` desde GitHub Packages. |

## 5. Comandos Rápidos e Índice de Reglas

**Gestor de paquetes oficial:** `yarn` (solo `yarn.lock`; `package-lock.json` eliminado).

```bash
yarn install --frozen-lockfile   # Instalar dependencias (requiere GITHUB_TOKEN en entorno)
yarn dev                         # Servidor local Astro (localhost:4321)
yarn build                       # Build estático SSG en dist/
yarn preview                     # Previsualizar dist/ localmente
yarn astro check                 # Verificación de tipos Astro / TypeScript
```

### Reglas y Workflows del Agente

- [architecture-and-astro.md](.agent/rules/architecture-and-astro.md) — Patrón Astro-first, `src/lib/ikeda.ts`, fusión de blog, SEO y frontera de seguridad (P0).
- [design-system-anami-ui.md](.agent/rules/design-system-anami-ui.md) — Sistema de diseño SCSS local en `src/styles/`, tokens, escala `1rem = 10px` (`1.6x`) y convenciones responsive.
- [devops-and-ci.md](.agent/rules/devops-and-ci.md) — `yarn`, `.npmrc` privado, despliegue SSG en Cloudflare Pages y flujo Docker/GitOps legado.
- [validate.md](.agent/workflows/validate.md) — Workflow `/validate` obligatorio antes de cerrar cualquier tarea.
