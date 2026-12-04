---
description: Valida tipos y compilación de anami-masoterapia antes de dar por cerrada cualquier tarea.
---

# Workflow `/validate`

Todo agente debe ejecutar este flujo de validación antes de dar por finalizada una tarea que modifique código, estilos, contenido o configuración.

## Pasos

1. **Verificar tipos de Astro y TypeScript:**
   ```bash
   yarn astro check
   ```
   - Debe finalizar sin errores de tipos en `.astro`, `.ts`, `.tsx` ni en esquemas Zod de `src/content/config.ts`.

2. **Verificar compilación de producción (SSG):**
   ```bash
   yarn build
   ```
   - Confirma que Vite, Astro, React, SCSS (`src/styles/`) y `@astrojs/sitemap` compilan correctamente en `dist/`.
   - Nota: `src/pages/index.astro` intenta consultar `GET ${PUBLIC_API_URL}/services` en build time. Si no hay backend local levantado, el build completará con un log de error en consola y `services = []`; verificar que no existan errores de compilación reales.

3. **Tests automatizados:**
   - Actualmente `package.json` **no tiene suite de tests** configurada. Si se añade un script `test` en el futuro, ejecutar `yarn test` en este paso.

4. **Revisión rápida de higiene:**
   - Confirmar que no se haya modificado ni regenerado `package-lock.json` (solo `yarn.lock` cuando cambien dependencias).
   - Confirmar que no se introdujeron secretos ni API Keys privadas en variables `PUBLIC_*`.
