# COMPETE · Instrucciones para Claude Code

Inteligencia competitiva para e-commerce (SaaS). Repositorio: scrapers en TypeScript (`scrapers/`), esquema Supabase (`supabase/migrations/`), panel Next.js (`web/`, lee también `web/AGENTS.md`). Detalles en `README.md` y `web/README.md`.

## Plan de trabajo (Trello)

- **El plan y las tareas viven en el tablero de Trello «Compete»: https://trello.com/b/89oWU2zs/compete** (conector de Trello). Lee la tarjeta «📌 Cómo funciona este tablero» al empezar cualquier sesión.
- Solo se coge trabajo de la lista **«✅ Lista para Claude Code»**. Si el usuario no dice qué hacer, propón la primera tarjeta de esa lista; si está vacía, propón la siguiente del Backlog de la fase más baja que no tenga la etiqueta roja (bloqueada o a la espera de una decisión) y espera su visto bueno.
- Cada tarjeta trae el encargo completo: Parte 1 de auditoría (sin cambios, resultado en un comentario de la tarjeta) → esperar confirmación → Parte 2 de implementación. Antes de cerrar, comprueba su «Hecho cuando».
- Una tarjeta = una rama = un PR. Nombre de rama: el que indica la tarjeta (`tarea/TXX-resumen`).
- Al empezar, mueve la tarjeta a «En curso» y deja la rama en un comentario; al abrir el PR, muévela a «En revisión» con el enlace. «Hecho» solo lo mueve Jaume.
- Si al trabajar aparecen ideas o fallos nuevos, crea una tarjeta en «📥 Bandeja»; no los implementes sin preguntar.
- Las decisiones se apuntan en la tarjeta «📋 Registro de decisiones» con fecha.
- Etiquetas: verde = Claude Code, amarillo = Jaume, naranja = Mario, rojo = bloqueada.

## Reuniones (Granola)

Las reuniones con Mario se graban en Granola. Para pasar una reunión al tablero, usa `/reunion <título o fecha>` (ver `.claude/commands/reunion.md`).

## Convenciones

- Todo en español: interfaz, comentarios, mensajes de commit y documentación.
- Migraciones nuevas en `supabase/migrations/` con marca de tiempo; nunca editar una ya aplicada.
- Las APIs de pago (DataForSEO) cuestan dinero: indica el coste estimado de cualquier llamada nueva y evita bucles sin límite.
- Desde sesiones en la nube no se llega a la API de DataForSEO: se prueba lanzando los workflows de GitHub Actions y leyendo sus logs.
