# Arquitectura y Convenciones Astro (`anami-masoterapia`)

## 1. Patrón Astro-First e Islas Interactivas

- **HTML estático por defecto:** Todo componente de contenido, layout o marketing debe ser `.astro` con cero JS de framework en el cliente. Para micro-interacciones simples (menú móvil en `Navbar.astro`, redirección a WhatsApp en `ServiceGrid.astro` y `CtaCard.astro`), usar `<script>` vanilla acotado al componente.
- **Islas React solo cuando hay estado complejo:** Actualmente existe una única isla React: `src/presentation/components/Calendar/AnamiCalendar.jsx`, montada en `src/pages/agenda.astro` con `client:only="react"`.
- **Directivas `client:*`:** No usar `client:load` ni hidratar secciones estáticas innecesariamente. Cualquier futura isla interactiva (p. ej. flujo de reserva pública) debe quedar aislada en `src/presentation/` y mantener desacoplada la capa de acceso a datos mediante interfaces en `src/domain/repositories/` e implementaciones en `src/infrastructure/repositories/`.
- **Legado Firebase:** `src/infrastructure/firebase/config.ts` y `FirebaseAppointmentRepository.ts` están obsoletos en el flujo activo. No agregar nuevas dependencias ni lecturas sobre Firestore.

## 2. Rutas, Content Collections y SEO

- **Rutas actuales (SSG en `astro.config.mjs`):**
  - `/` (`src/pages/index.astro`): Landing principal. Consume `GET ${PUBLIC_API_URL}/services` en tiempo de build y renderiza `Hero`, `Bio`, `ServiceGrid`, `HotelSection`, `CtaCard` y `ContactSection`.
  - `/agenda` (`src/pages/agenda.astro`): Contenedor de `AnamiCalendar`.
  - `/blog` (`src/pages/blog/index.astro`): Listado ordenado por `pubDate` descendente, filtrando `({ data }) => !data.draft`.
  - `/blog/[...slug]` (`src/pages/blog/[...slug].astro`): Generación estática vía `getStaticPaths()` sobre la colección `blog`.
- **Content Collection `blog` (`src/content/config.ts`):**
  - Esquema Zod obligatorio: `title`, `description`, `pubDate` (`Date`), `author` (default `"Anette Lagos"`), `image`, `category` (`"Bienestar" | "Salud" | "Tips" | "Novedades" | "Belleza"`), `featured` (default `false`), `draft` (default `false`).
- **Preservación estricta de SEO:**
  - **No renombrar slugs** existentes en `src/content/blog/*.md` ni romper rutas públicas (`/`, `/agenda`, `/blog`, `/blog/<slug>`) sin redirección explícita.
  - Todas las páginas deben usar `src/layouts/HomeLayout.astro`, que inyecta `SeoHead.astro` (canonical, Open Graph, Twitter Card, JSON-LD `WebSite` + `WebPage` + `LocalBusiness`/`HealthAndBeautyBusiness`) y `GoogleAnalitycs.astro`.
  - Pasar siempre `title` y `description` descriptivos en cada `<Layout ...>`; en posts del blog pasar también `image` e `imageAlt`.
  - Mantener `site: "https://temucomasajes.cl"` en `astro.config.mjs` y `public/robots.txt` apuntando a `sitemap-index.xml`.

## 3. Frontera de Datos y Seguridad (P0)

- **Prohibición absoluta de secretos en `PUBLIC_*`:** Toda variable con prefijo `PUBLIC_` se compila en texto plano dentro del bundle del navegador. **Nunca** exponer API Keys privadas (`X-Api-Key`), tokens administrativos ni credenciales de `ikeda-monolith` en variables `PUBLIC_*`, componentes React (`AnamiCalendar.jsx`) ni scripts `<script>` de cliente.
- **Endpoints permitidos desde el navegador:** El cliente (`src/core/api/client.ts`) solo puede invocar endpoints públicos de `anami-backend` (hoy `GET /appointments`, y a futuro endpoints públicos de disponibilidad/creación de reservas).
- **Consumo futuro con API Key:** Si una integración futura requiere `X-Api-Key` hacia `ikeda-monolith` u otro servicio privado, debe ejecutarse **exclusivamente en el servidor/build de Astro** (frontmatter `.astro` o endpoints server-side si se habilita SSR/hybrid), leyendo variables sin prefijo `PUBLIC_`.
- **Sin lógica administrativa ni financiera:** No implementar cálculos de `anamiShare`/`hotelShare`, autenticación de la terapeuta ni vistas de backoffice en este repositorio.
