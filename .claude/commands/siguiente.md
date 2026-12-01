---
description: Elige la siguiente tarea del plan y prepara cómo hacerla
argument-hint: [ID de tarea opcional, p. ej. F2.1]
---

Lee `docs/ROADMAP.md`.

- Si me das un ID ($ARGUMENTS), trabaja esa tarea.
- Si no, elige la primera tarea `[ ]` de la fase más baja que no esté bloqueada (`[!]`) ni a la espera de decisión (`[?]`). Dime cuál es y por qué.

Antes de escribir código:

1. Revisa el código relacionado y explícame en pocas líneas qué hay ya hecho y qué falta.
2. Propón un plan corto (ficheros a tocar, migraciones, coste de API si lo hay) y cómo se comprobará el criterio «Hecho cuando».
3. Espera mi visto bueno.

Después: crea la rama, implementa, prueba, marca la tarea como `[x]` en el ROADMAP en el mismo PR y abre el PR.
