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
   - Debe finalizar sin errores de tipos en `.astro`, `.ts`, `.tsx` ni en esquemas Zod de `src/content/config.ts`. *(Nota: requiere `@astrojs/check` y `typescript` instalados en `devDependencies`).*

2. **Verificar compilación de producción (SSG):**
   ```bash
   yarn build
   ```
   - Confirma que Vite, Astro, React, `@ikedadev/sdk`, SCSS (`src/styles/`) y `@astrojs/sitemap` compilan correctamente en `dist/`.
   - Nota: Sin `IKEDA_API_URL`/`IKEDA_API_KEY` en local, `src/lib/ikeda.ts` emite un aviso y compila con fallbacks de `src/utils/data.ts` + Markdown locales. Con credenciales configuradas en producción, un fallo de `ikeda-monolith` abortará el build intencionalmente.

3. **Tests automatizados:**
   - Actualmente `package.json` **no tiene suite de tests** configurada. Si se añade un script `test` en el futuro, ejecutar `yarn test` en este paso.

4. **Revisión rápida de higiene y seguridad (P0):**
   - Confirmar que no existe `package-lock.json` ni referencias a `firebase`.
   - Confirmar que `IKEDA_API_KEY` y `src/lib/ikeda.ts` no aparecen en el bundle cliente (`dist/_astro/*.js`) ni en islas React.
