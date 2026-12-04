# `anami-masoterapia` — Memoria Persistente del Proyecto

> **Regla de oro:** Este archivo refleja el estado real del repositorio. Ante cualquier duda, verificar contra el código fuente antes de asumir cambios no implementados.

## 1. Identidad y Propósito

- **Producto:** Sitio web público oficial de **Anami Masoterapia** (`https://temucomasajes.cl`), negocio de masoterapia profesional en Temuco y Padre las Casas, Chile.
- **Stack actual:** Astro `^5.16.3` + React `^19.2.1` (`@astrojs/react`) + TypeScript (`astro/tsconfigs/strict`) + sistema de diseño SCSS internalizado en `src/styles/` + `sass-embedded` `^1.99.0` + `@astrojs/sitemap`.
- **Modo de renderizado actual:** **Estático (`static` / SSG)** — `astro.config.mjs` no declara `output` ni adaptador SSR (`build.inlineStylesheets: "auto"`). Se sirve como bundle estático desde `nginx:alpine`.

## 2. Frontera de Responsabilidades

- **SÍ vive aquí:**
  - Sitio público SEO-first (landing, secciones editoriales, metadatos Open Graph / Twitter / JSON-LD en `SeoHead.astro`, sitemap automático y `robots.txt`).
  - Diseño editorial basado en el sistema de diseño SCSS/BEM `.an-*` internalizado en `src/styles/`.
  - Blog estático gestionado con Astro Content Collections (`src/content/blog/*.md`).
  - Vista pública de disponibilidad/agenda (`AnamiCalendar` en `/agenda`) consumiendo endpoints públicos de `anami-backend`.
- **NO vive aquí:**
  - Lógica financiera (`anamiShare`/`hotelShare`), reglas de negocio de cobro/comisiones, autenticación de la masoterapeuta ni panel administrativo (pertenecen a `anami-backend` y al Portal SaaS de `ikedadev-platform`).
- **Consumo de datos actual:**
  - **Servicios (`/`):** `fetch` en **build time** en `src/pages/index.astro` hacia `GET ${PUBLIC_API_URL}/services` (si falla en build, renderiza lista vacía `[]`).
  - **Blog (`/blog` y `/blog/[...slug]`):** Markdown local en `src/content/blog/` (7 artículos), validado con Zod en `src/content/config.ts`.
  - **Agenda (`/agenda`):** Isla React `client:only="react"` (`AnamiCalendar.jsx`) que consulta en **runtime del navegador** `GET ${PUBLIC_API_URL}/appointments?from=...&to=...&limit=100` vía `ApiAppointmentRepository` (solo lectura de bloques ocupados; aún sin formulario de reserva).
  - **Datos estáticos (`src/utils/data.ts`):** `hotelFeatures` y `contactInfo`. El agendamiento en cards de servicios y CTA redirige a WhatsApp (`wa.me/56963564897`).
  - **Legado sin uso activo:** `firebase` (`^12.6.0`), `src/infrastructure/firebase/config.ts` y `FirebaseAppointmentRepository.ts` siguen en el repo, pero `AnamiCalendar.jsx` ya usa `ApiAppointmentRepository`.

## 3. Mapa del Repositorio (`src/`)

```text
src/
├── pages/
│   ├── index.astro              # Landing SSG (fetch de /services en build)
│   ├── agenda.astro             # Wrapper de /agenda + isla AnamiCalendar
│   └── blog/
│       ├── index.astro          # Listado de artículos (excluye draft: true)
│       └── [...slug].astro      # Artículo individual (getStaticPaths)
├── layouts/
│   └── HomeLayout.astro         # Shell HTML, main.scss, global.css, Navbar, Footer, WA
├── components/
│   ├── SeoHead.astro            # Meta tags, OG/Twitter, Google Fonts, JSON-LD
│   ├── GoogleAnalitycs.astro    # Script GA4 (usa PUBLIC_GA_ID)
│   └── home/                    # Componentes Astro estáticos (.an-* + SCSS)
│       ├── Navbar.astro         # Sticky + menú hamburguesa con <script> vanilla
│       ├── Hero.astro           # Portada principal con badge
│       ├── Bio.astro            # Sección biografía Anette L.
│       ├── ServiceGrid.astro    # Grilla de servicios (click -> WhatsApp)
│       ├── HotelSection.astro   # Experiencia Tierra del Sur + SVGs inline
│       ├── CtaCard.astro        # Banner CTA con glassmorphism (click -> WhatsApp)
│       ├── ContactSection.astro # 4 tarjetas de contacto
│       ├── BlogCard.astro       # Tarjeta de preview de artículo
│       ├── Footer.astro         # Pie de página
│       └── WhatsappButton.astro # Botón flotante WhatsApp
├── content/
│   ├── config.ts                # Esquema Zod de la colección 'blog'
│   └── blog/*.md                # 7 posts en Markdown
├── presentation/components/Calendar/
│   ├── AnamiCalendar.jsx        # Única isla React (client:only="react")
│   └── AnamiCalendar.css        # Estilos desktop grid + vista móvil
├── core/api/client.ts           # Cliente fetch (get/post) con PUBLIC_API_URL
├── domain/
│   ├── models/                  # Appointment.ts, FeatureHotel.ts
│   └── repositories/            # IAppointmentRepository.ts
├── infrastructure/
│   ├── repositories/            # ApiAppointmentRepository.ts (activo), Firebase* (legado)
│   └── firebase/config.ts       # Config Firestore (legado, no importado en UI)
├── styles/
│   ├── main.scss                # Punto de entrada SCSS del design system internalizado
│   ├── global.css               # Smooth scroll, body bg, scroll-margin-top
│   ├── abstracts/               # _colors.scss (clr()), _variables.scss, _mixins.scss
│   ├── base/                    # _reset.scss, _base.scss (62.5%), _typography.scss
│   ├── layout/                  # _container.scss (.an-container)
│   └── components/              # _button.scss (.an-button)
└── utils/data.ts                # hotelFeatures y contactInfo
```

## 4. Integraciones y Variables de Entorno

> Actualmente **no existe `.env.example`** en el repositorio. Todas las variables activas son `PUBLIC_*` (se inyectan en build y quedan expuestas en el bundle cliente). **No existen variables privadas de servidor en `src/`.**

| Variable | Ámbito | Dónde se usa | Valor / Fallback actual | En Docker / CI |
| :--- | :--- | :--- | :--- | :--- |
| `PUBLIC_API_URL` | Build + Cliente | `src/pages/index.astro`, `src/core/api/client.ts` | Fallbacks locales distintos: `localhost:3000/v1` (`index.astro`) y `localhost:4001/v1` (`client.ts`). CI: `main` → `https://api.temucomasajes.cl/v1`, `develop` → `https://api-qa.temucomasajes.cl/v1` | Sí (`ARG`/`ENV` en `Dockerfile` y `build.yml`) |
| `PUBLIC_GA_ID` | Build + Cliente | `src/components/GoogleAnalitycs.astro` | Secreto `PUBLIC_GA_ID` en GitHub Actions | Sí (`ARG`/`ENV` en `Dockerfile` y `build.yml`) |
| `PUBLIC_FIREBASE_*` (6 vars) | Legado (inactivo) | `src/infrastructure/firebase/config.ts` | `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID` | No |
| `NODE_ENV` | Contenedor local | `docker-compose.yml` | `production` | Solo Compose |

## 5. Comandos Rápidos e Índice de Reglas

**Gestor de paquetes oficial:** `yarn` (usado en `Dockerfile` con `--frozen-lockfile`; ignorar `package-lock.json` legado y nunca mezclarlo).

```bash
yarn install --frozen-lockfile   # Instalar dependencias
yarn dev                         # Servidor local Astro (localhost:4321)
yarn build                       # Build estático en dist/ (requiere API accesible para /services)
yarn preview                     # Previsualizar dist/ localmente
yarn astro check                 # Verificación de tipos Astro / TypeScript
```

### Reglas y Workflows del Agente

- [architecture-and-astro.md](.agent/rules/architecture-and-astro.md) — Patrón Astro-first, rutas, Content Collections, SEO y frontera de seguridad (P0).
- [design-system-anami-ui.md](.agent/rules/design-system-anami-ui.md) — Sistema de diseño SCSS local en `src/styles/`, tokens, escala `1rem = 10px` (`1.6x`) y convenciones responsive.
- [devops-and-ci.md](.agent/rules/devops-and-ci.md) — `yarn`, Docker multi-stage (Node 20 → Nginx), precauciones de build y flujo GitOps en `ikedadev-infra`.
- [validate.md](.agent/workflows/validate.md) — Workflow `/validate` obligatorio antes de cerrar cualquier tarea.
