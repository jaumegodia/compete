---
description: Pasa una reunión de Granola al plan de acción (docs/ROADMAP.md)
argument-hint: <título o fecha de la reunión>
---

Lee la reunión de Granola «$ARGUMENTS» (búscala con el conector de Granola; si hay varias candidatas, pregunta cuál). Si el conector no está disponible, pide al usuario que pegue el resumen.

Después:

1. Extrae solo lo que trata de COMPETE: ideas, mejoras, decisiones, problemas detectados y tareas.
2. Lee `docs/ROADMAP.md` y, para cada punto:
   - Si encaja en una tarea existente, actualízala (estado, decisión, bloqueo) en vez de duplicarla.
   - Si es una tarea nueva y clara, añádela a la fase que corresponda con ID, descripción y criterio «Hecho cuando».
   - Si es una idea aún sin definir, añádela a «Bandeja de entrada» con fecha y origen.
   - Si es una decisión, añádela al «Registro de decisiones».
3. Actualiza la fecha de «Última actualización».
4. Enséñame un resumen de los cambios (tareas nuevas, actualizadas, decisiones) antes de hacer commit. Con mi visto bueno, crea la rama `roadmap-<fecha>`, haz commit y abre un PR.

No implementes ninguna tarea en este comando: solo actualiza el plan.
