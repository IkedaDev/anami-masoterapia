# Sistema de Diseño y Estilos (`src/styles/`)

## 1. Fuente Única de Verdad (Design System Local)

- **Ubicación oficial:** El sistema de diseño de Anami (extraído de `@ikedadev/anami-ui` sin dependencia externa) vive localmente en `src/styles/`:
  - `src/styles/main.scss`: Punto de entrada que reexporta abstracts, base, layout y componentes usados.
  - `src/styles/abstracts/`: `_colors.scss` (mapa `$anami-colors` y función `clr()`), `_variables.scss` y `_mixins.scss` (`respond-to`, `flex-center`, `text-style`).
  - `src/styles/base/`: `_reset.scss`, `_base.scss` (`html { font-size: 62.5%; }`), `_typography.scss` (`.an-text--*`).
  - `src/styles/layout/`: `_container.scss` (`.an-container`, `.an-section--padding`).
  - `src/styles/components/`: `_button.scss` (`.an-button`, variantes y tamaños).
- **Carga global:** `src/layouts/HomeLayout.astro` importa `../styles/main.scss` antes de `../styles/global.css`. No duplicar este import en componentes hijos.
- **Imports SCSS obligatorios en componentes `.astro` (`<style lang="scss">`):**
  ```scss
  @use "../../styles/abstracts/colors" as *;
  @use "../../styles/abstracts/variables" as *;
  ```
- **Prohibido hardcodear colores o tipografías del design system:**
  - Usar `clr('bg', 'body' | 'surface' | 'footer')`, `clr('text', 'main' | 'light')`, `clr('brand', 'primary' | 'secondary' | 'blob')`, `clr('feedback', 'success' | 'danger' | 'warning' | 'info')`.
  - Usar las variables SCSS locales: `$font-main`, `$font-accent` (Playfair Display), `$font-signature` (Dancing Script), `$font-weight-light`, `$font-weight-regular`, `$font-weight-medium`, `$font-weight-bold`, `$radius-sm`, `$radius-md`, `$radius-lg`, `$radius-pill`, `$shadow-soft`, `$shadow-hover`, `$transition-base`.
  - Única excepción justificada de color literal: `#25D366` (verde oficial de WhatsApp en `WhatsappButton.astro`).

## 2. Escala Tipográfica y Base `rem` (Crítico)

- **Base `1rem = 10px` (escala `1.6x` sobre base 16px):** `src/styles/base/_base.scss` fija `html { font-size: 62.5%; }` (`1rem = 10px`) y `body { font-size: 1.6rem; }` (`16px`). Todos los componentes escalan sus medidas en `rem` con factor `1.6` respecto a 16px (ej. `1.6rem = 16px`, `2.4rem = 24px`, `3.2rem = 32px`, `7.2rem = 72px`).
- **Precaución al crear o editar estilos:**
  - Nunca escribir `font-size: 1rem` esperando `16px` (se verá de `10px`).
  - Referencias reales del repo: cuerpo de texto `1.6rem`–`1.76rem`, subtítulos/tags `1.2rem`–`1.28rem`, títulos de sección `4.48rem`–`5.6rem`, título Hero `7.2rem` (`4.8rem` en móvil), título de post `6.4rem` (`3.6rem` en móvil).
- **Fuentes cargadas en `SeoHead.astro`:** `Outfit` (principal), `Playfair Display` (acento editorial en Hero) y `Dancing Script` (firma en Bio).

## 3. Convenciones Visuales, BEM y Responsive

- **Nomenclatura BEM con prefijo `.an-*`:** Todos los componentes Astro siguen `.an-<bloque>`, `.an-<bloque>__<elemento>`, `.an-<bloque>--<modificador>` (ej. `.an-navbar`, `.an-hero`, `.an-bio`, `.an-services`, `.an-service-card`, `.an-hotel`, `.an-cta-premium`, `.an-contact-premium`, `.an-blog-card`, `.an-post-premium`, `.an-footer`, `.an-whatsapp-float`).
  - Nota: `AnamiCalendar.css` usa `.anami-calendar` y clases sin prefijo `.an-*`; al refactorizarlo, alinear progresivamente con el sistema en `src/styles/`.
- **Contenedores y ritmo vertical:** Anchos máximos entre `1100px` (`Bio`, hero de post), `1200px` (`ServiceGrid`, `HotelSection`, `CtaCard`, `ContactSection`, `Blog`) y `1300px` (`Navbar`, `Hero`); `1400px` en `/agenda`. `global.css` aplica `scroll-behavior: smooth` y `div[id] { scroll-margin-top: 100px; }` para compensar el navbar sticky.
- **Animaciones y micro-interacciones:**
  - `Navbar`: sticky con `backdrop-filter: blur(8px)`, subrayado animado (`underline-animation`), menú hamburguesa que rota a `"X"` y bloquea `document.body.style.overflow` al abrirse.
  - `ServiceGrid` / `BlogCard` / `ContactSection`: elevación en hover (`translateY(-5px)` a `-8px`) con `$shadow-hover` y `$transition-base`.
  - `CtaCard`: panel con `backdrop-filter: blur(12px)`, zoom suave en la imagen de fondo (`scale(1.08)` en `1.2s`) sin desplazar la card interna.
- **Breakpoints responsive reales:**
  - `<= 900px`: `Hero` y `HotelSection` colapsan a 1 columna centrada (en `Hero` se oculta `.an-hero__badge`; en `HotelSection` la imagen pasa arriba con `order: -1`).
  - `<= 768px`: `Navbar` pasa a drawer móvil full-screen; `Bio`, `ContactSection`, `CtaCard` y `Blog` ajustan padding y tipografía; `AnamiCalendar` oculta la grilla desktop (`.calendar-view-desktop`) y muestra tarjetas por día (`.calendar-view-mobile`).
