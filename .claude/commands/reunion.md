---
description: Pasa una reunión de Granola al tablero de Trello de Compete
argument-hint: <título o fecha de la reunión>
---

Lee la reunión de Granola «$ARGUMENTS» (búscala con el conector de Granola; si hay varias candidatas, pregunta cuál). Si el conector no está disponible, pide al usuario que pegue el resumen.

Después:

1. Extrae solo lo que trata de COMPETE: ideas, mejoras, decisiones, problemas detectados y tareas.
2. Lee el tablero de Trello «Compete» (https://trello.com/b/89oWU2zs/compete) y, para cada punto:
   - Si encaja en una tarjeta existente, propón actualizarla (descripción, comentario, etiqueta roja si queda bloqueada) en vez de duplicarla.
   - Si es una tarea nueva y clara, propón una tarjeta para el Backlog con el formato del tablero: título `TXX · [Fase] Qué` (siguiente número libre), contexto con el origen y la fecha, Parte 1 de auditoría → Parte 2 de implementación, «Hecho cuando» y etiqueta de responsable.
   - Si es una idea aún sin definir, propón una tarjeta en «📥 Bandeja» con fecha y origen.
   - Si es una decisión, propón añadirla a la tarjeta «📋 Registro de decisiones».
3. Enséñame un resumen de los cambios (tarjetas nuevas, actualizadas, decisiones) y, con mi visto bueno, aplícalos en Trello.

No implementes ninguna tarea en este comando: solo actualiza el tablero. No muevas nada a «✅ Lista para Claude Code»: eso lo hago yo.
