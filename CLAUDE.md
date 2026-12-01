# COMPETE · Instrucciones para Claude Code

Inteligencia competitiva para e-commerce (SaaS). Repositorio: scrapers en TypeScript (`scrapers/`), esquema Supabase (`supabase/migrations/`), panel Next.js (`web/`, lee también `web/AGENTS.md`). Detalles en `README.md` y `web/README.md`.

## Plan de trabajo

- **`docs/ROADMAP.md` es la lista de tareas del proyecto.** Léela al empezar cualquier sesión.
- Si el usuario no dice qué hacer, propón la siguiente tarea pendiente de la fase más baja que no esté bloqueada (`[!]`) ni a la espera de decisión (`[?]`).
- Una tarea = una rama = un PR. Nombre de rama: `f1-1-esencial-9-euros` (ID + resumen).
- En el mismo PR: marca la tarea como `[x]` en `docs/ROADMAP.md` y, si se tomó alguna decisión, añádela al «Registro de decisiones» con fecha.
- Si al trabajar aparecen ideas o fallos nuevos, añádelos a «Bandeja de entrada»; no los implementes sin preguntar.
- Antes de cerrar una tarea, comprueba su criterio «Hecho cuando».

## Reuniones (Granola)

Las reuniones con Mario se graban en Granola. Para pasar una reunión al plan, usa `/reunion <título o fecha>` (ver `.claude/commands/reunion.md`).

## Convenciones

- Todo en español: interfaz, comentarios, mensajes de commit y documentación.
- Migraciones nuevas en `supabase/migrations/` con marca de tiempo; nunca editar una ya aplicada.
- Las APIs de pago (DataForSEO) cuestan dinero: indica el coste estimado de cualquier llamada nueva y evita bucles sin límite.
- Desde sesiones en la nube no se llega a la API de DataForSEO: se prueba lanzando los workflows de GitHub Actions y leyendo sus logs.
