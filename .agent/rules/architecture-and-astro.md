# Arquitectura y Convenciones Astro (`anami-masoterapia`)

## 1. Patrón Astro-First e Islas Interactivas

- **HTML estático por defecto (SSG):** Mantener `astro.config.mjs` en modo `static` sin adaptador SSR. Todo componente de contenido, layout o marketing debe ser `.astro` con cero JS de framework en el cliente. Para micro-interacciones simples (`Navbar.astro`, `ServiceGrid.astro`, `CtaCard.astro`), usar `<script>` vanilla acotado al componente.
- **Islas React solo cuando hay estado complejo:** Existe una única isla React: `src/presentation/components/Calendar/AnamiCalendar.jsx`, montada en `src/pages/agenda.astro` con `client:only="react"`.
- **Directivas `client:*`:** No usar `client:load` ni hidratar secciones estáticas innecesariamente. Mantener la arquitectura limpia de `AnamiCalendar` desacoplada vía `src/domain/repositories/` y `src/infrastructure/repositories/ApiAppointmentRepository.ts`.
- **Sin Firebase:** `firebase` y sus repositorios legados fueron eliminados. No reintroducir Firestore.

## 2. Integración Build-Time (`src/lib/ikeda.ts`), Rutas y SEO

- **Cliente único `@ikedadev/sdk` (`src/lib/ikeda.ts`):**
  - Instancia `createIkedaClient({ routing: { mode: 'monolith', baseUrl: IKEDA_API_URL }, auth: { type: 'apiKey', apiKey: IKEDA_API_KEY } })` exclusivamente en build-time.
  - **Catálogo (`getActiveServices()`):** Consulta `ikeda.catalog.searchItems` (`is_active = true`, `item_type = 'SERVICE'`) y mapea a `ServiceGrid.astro` (precio CLP, duración, `imageUrl?`).
  - **Secciones (`getPublishedSections()`):** Una sola llamada `ikeda.content.listSections({ status: 'PUBLISHED' })` mapeada por `section_key` (`hero`, `bio`, `hotel`, `cta`, `contact`) con fallback por campo hacia `src/utils/data.ts`.
  - **Blog fusionado (`getMergedBlogPosts()`):** Combina `ikeda.content.listArticles({ status: 'PUBLISHED' })` con `src/content/blog/` (si un `slug` existe en ambos, prevalece `content-api`; los locales siguen compilándose para evitar `404` en Google).
  - **Resiliencia en build:** Sin `IKEDA_API_KEY` en desarrollo local usa fallbacks y loguea aviso; si hay credenciales y la API falla en `import.meta.env.PROD`, lanza error explícito para evitar desplegar una landing vacía.
- **Rutas actuales (SSG):**
  - `/` (`src/pages/index.astro`): Landing principal.
  - `/agenda` (`src/pages/agenda.astro`): Disponibilidad pública (`GET ${PUBLIC_API_URL}/appointments/availability?date=YYYY-MM-DD&durationMinutes=40`) + reserva por WhatsApp.
  - `/blog` (`src/pages/blog/index.astro`) y `/blog/[...slug]` (`src/pages/blog/[...slug].astro`): Renderiza `content_html` sanitizado con `set:html` (o `<Content />` si es Markdown local) y propaga `meta_title`, `meta_description`, `og_image_url`, `canonical_url` y `noindex` a `SeoHead.astro`.
- **Preservación estricta de SEO:**
  - **No renombrar slugs** existentes en `src/content/blog/*.md` ni romper rutas públicas (`/`, `/agenda`, `/blog`, `/blog/<slug>`).
  - Todas las páginas deben usar `src/layouts/HomeLayout.astro` → `SeoHead.astro` (con ambas direcciones oficiales en JSON-LD: `Newuen Antu 962, Temuco` y `Manuel Ladino Curiqueo 1212, Padre las Casas`).

## 3. Frontera de Datos y Seguridad (P0)

- **Prohibición absoluta de secretos en `PUBLIC_*`:** Toda variable `PUBLIC_*` se compila en texto plano en el bundle cliente. **Nunca** exponer `IKEDA_API_KEY`, `IKEDA_API_URL`, tokens administrativos ni importar `src/lib/ikeda.ts` dentro de islas React (`AnamiCalendar.jsx`) o `<script>` de cliente.
- **Endpoints permitidos desde el navegador:** `src/core/api/client.ts` es estrictamente solo lectura (`GET`) y solo invoca endpoints públicos de `anami-backend` (`GET /appointments/availability`), sin enviar autenticación ni exponer PII de pacientes.
- **Sin lógica administrativa ni financiera:** No implementar cálculos de `anamiShare`/`hotelShare`, autenticación de la terapeuta ni vistas de backoffice en este repositorio.
