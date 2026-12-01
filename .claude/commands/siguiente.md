---
description: Coge la siguiente tarjeta del tablero de Trello y prepara cómo hacerla
argument-hint: [ID de tarjeta opcional, p. ej. T05]
---

Lee el tablero de Trello «Compete» (https://trello.com/b/89oWU2zs/compete).

- Si me das un ID ($ARGUMENTS), trabaja esa tarjeta.
- Si no, coge la primera tarjeta de «✅ Lista para Claude Code». Si está vacía, dime cuál propones del Backlog (fase más baja, sin etiqueta roja) y por qué, y espera a que la mueva yo.

Antes de escribir código:

1. Mueve la tarjeta a «En curso».
2. Haz la Parte 1 de la tarjeta (auditoría sin cambios): revisa el código relacionado y deja en un comentario de la tarjeta qué hay ya hecho, qué falta y un plan corto (ficheros, migraciones, coste de API si lo hay, cómo se comprobará el «Hecho cuando»).
3. Espera mi visto bueno.

Después: crea la rama que indica la tarjeta, implementa, prueba, abre el PR, deja el enlace en un comentario y mueve la tarjeta a «En revisión».
