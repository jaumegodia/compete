# COMPETE · Plan de acción

> Fuente única de tareas del proyecto. Claude Code la lee al empezar (ver `CLAUDE.md`).
> Cada tarea tiene un ID (`F1.2`), un estado y un criterio de «hecho». Al cerrar una tarea se marca `[x]` en el mismo PR.
> Las ideas nuevas de reuniones entran primero en **Bandeja de entrada** y luego se asignan a una fase.

**Estados:** `[ ]` pendiente · `[~]` en curso · `[x]` hecho · `[?]` falta una decisión (ver «Decisión») · `[!]` bloqueado (ver «Bloqueo»)

Última actualización: 2026-12-01 (reunión con Mario «Experta, Compete, Nubi y Toti»)

---

## Principios (de las reuniones)

- **No ser replicable con IA en minutos.** El valor está en el histórico acumulado (precios, anuncios, reseñas, tráfico desde el primer día), en las fuentes de pago ya integradas (DataForSEO, Transparency) y en las conclusiones, no solo en las tablas. Cada fase debe reforzar eso.
- **Exprimir el plan básico antes de añadir más planes.** Entrada barata, y que el básico enseñe lo que se pierde.
- **Primero consolidar usuarios y planes, luego GEO.**

---

## Fase 1 · Planes y precios (alinear con la reunión del 1 dic)

Hoy en `plans`: Esencial 19 € (1 proyecto, 3 competidores, catálogo + promos) · Crecimiento 49 € (2 / 6, + reseñas + anuncios) · Pro 99 € (5 / 15, + SEO + alertas).
Acordado con Mario: **9 €** básico (1 / 3) · **49 €** (2 / 6 + Trustpilot + Google Ads) · **99 €** agencia.

- [ ] **F1.1 Esencial a 9 €/mes.** Migración que actualiza `plans` (basic: `monthly_eur = 9`), nuevo precio en Stripe y `stripe_price_monthly`; textos de `/precios`.
  Hecho cuando: `/precios` muestra 9 €, el checkout cobra 9 € en modo test y el webhook asigna `basic`.
  - [?] Decisión: precio anual del Esencial (¿90 €?).
- [ ] **F1.2 Pro → «Agencia» 99 €.** Renombrar el plan y revisar límites (hoy 5 proyectos / 15 competidores).
  - [?] Decisión: límites del plan Agencia y si incluye informes de marca blanca.
- [ ] **F1.3 Comprobar que los límites se aplican.** `max_projects`, `max_competitors` y `features` se respetan en el alta, en `/p/[project]/marcas` y en las páginas de cada módulo (reseñas, publicidad, tráfico). Añadir tests.
  Hecho cuando: un workspace `basic` no puede crear un 2.º proyecto ni un 4.º competidor, y no ve datos de reseñas ni anuncios.
- [ ] **F1.4 Exprimir el básico: módulos bloqueados como gancho.** En Esencial, las páginas de reseñas, publicidad y tráfico muestran una vista previa difuminada con un dato real («Tu competidor X lanzó 21 anuncios nuevos esta semana») y un botón para mejorar el plan.
  Hecho cuando: cada módulo bloqueado enseña al menos un dato real y enlaza al checkout del plan siguiente.

## Fase 2 · Webs que no se pueden capturar

Caso real: Flex y Maxcolchón bloquean el scraper (403 anti-bots). Hoy se resuelve a mano pasando la web a `google_shopping`. Un cliente no puede hacerlo.

- [x] **F2.1 Comprobación de accesibilidad al añadir un competidor.** Al elegir un competidor en `/empezar` o en `marcas`, una prueba rápida (robots.txt, sitemap, `products.json` / Store API, una ficha con JSON-LD) devuelve `accesible` / `solo vía Google Shopping` / `no accesible`, reutilizando la detección y los diagnósticos de `scrapers/`.
  Hecho cuando: con flex.es y maxcolchon.com devuelve «no accesible por captura directa» en menos de 15 s.
  Hecho (2026-12-05): `web/lib/site-access.ts`; se prueba con `npm run check-access -- <webs>` o con el modo `access` del workflow de captura.
- [x] **F2.2 Aviso y alternativas en el alta.** Si un competidor no es accesible, avisar con un mensaje claro y proponer competidores alternativos accesibles de `competitor_suggestions`, ordenados por `competitor-ranking`.
- [ ] **F2.3 Respaldo automático con Google Shopping.** Si la captura directa falla, buscar el vendedor en Google Shopping (DataForSEO) y, si aparece, configurar la web como `google_shopping` sin intervención (`seller`, `brand`, `queries`).
  Hecho cuando: añadir maxcolchon.com desde cero termina con productos en la base sin tocar SQL.
- [ ] **F2.4 Aviso cuando una web deja de ser accesible.** Si `scrape_runs` registra «Web bloqueada por protección anti-bots» en una web que antes funcionaba, mostrar un aviso en el panel del proyecto (y en el email semanal, F4.3).

## Fase 3 · Consolidar la estructura de usuarios

Ya existen workspaces, proyectos, planes, prueba gratuita y Stripe (migraciones del 27–29 nov). Falta probarlo como cliente externo.

- [ ] **F3.1 Recorrido completo con un usuario externo.** Registro → `/empezar` → prueba → fin de la prueba → pago → primer informe. Anotar los fallos en la Bandeja de entrada.
- [ ] **F3.2 Revisión de seguridad.** Supabase advisors + políticas RLS de todas las tablas (un usuario no puede leer proyectos de otro workspace). Corregir lo que salga.
- [ ] **F3.3 Fin de la prueba.** Comportamiento al caducar `trial_ends_at`: qué se ve, qué se deja de capturar, emails de aviso a 3 días y el último día (Resend).
- [ ] **F3.4 Coste por cliente.** Calcular el coste de DataForSEO por proyecto y por plan (captura, Shopping, SEO, reseñas, anuncios) para confirmar que el plan de 9 € tiene margen.
  Hecho cuando: hay una tabla de coste mensual por plan en `docs/costes.md`.

## Fase 4 · De comparador de precios a «analista de marketing»

Idea de Mario: que Compete funcione como un analista de marketing que vigila productos nuevos, promociones, redes sociales, reputación y anuncios, y saca conclusiones.

- [!] **F4.1 Ideas de la presentación de Media Diamond.** Revisarla y pasar a la Bandeja de entrada las funcionalidades que encajen.
  Bloqueo: falta la presentación (Mario la tiene que pasar).
- [ ] **F4.2 Lanzamientos de productos.** Página o bloque «Lanzamientos» a partir de los eventos `new_product` y `removed_product` ya guardados en `events`, por competidor y semana.
- [ ] **F4.3 Informe semanal del analista (email).** Cada lunes, un resumen escrito con IA de la semana para cada proyecto: cambios de precio, promociones, lanzamientos, anuncios nuevos, reseñas y tráfico, con 3 conclusiones y 3 acciones recomendadas. Envío con Resend. (Sustituye al pendiente «Informe semanal automático».)
  Hecho cuando: Marmota recibe el email del lunes con datos reales y Mario lo da por bueno.
- [ ] **F4.4 Anuncios en Meta.** Meta Ad Library API (Facebook/Instagram; en la UE incluye alcance estimado). Mismo esquema que `ads` / `ad_snapshots`.
- [ ] **F4.5 Presencia en redes sociales.** Investigar la fuente de datos (seguidores, frecuencia de publicación, interacción en Instagram/TikTok/Facebook): coste, fiabilidad y términos de uso. Resultado: `docs/fuentes-redes.md` con la recomendación.
- [ ] **F4.6 Google Reviews.** Identificar la ficha de cada marca y guardar puntuación y reseñas (complementa Trustpilot).

## Fase 5 · GEO

- [?] **F5.1 Definir el alcance.** Decisión: confirmar si «GEO» se refiere a la visibilidad de las marcas en respuestas de IA (ChatGPT, Perplexity, AI Overviews), que se trató como oportunidad el 24 nov, o a geolocalización. No se empieza hasta cerrar las fases 1–3.

## Pendientes técnicos heredados

- [ ] **T.1** Optimizar la captura de Emma (visitar solo fichas conocidas + URLs nuevas del sitemap).
- [ ] **T.2** Precio tachado de Emma y Marmota leyendo el HTML de la ficha.
- [ ] **T.3** Keywords compartidas y huecos entre marcas (`domain_intersection`).
- [ ] **T.4** Share of voice en Google Shopping (visibilidad, sin separar anuncio de orgánico).
- [?] **T.5** Confirmar con Marmota quién es «Pixidis SARLU» (anuncios que enlazan a flex.es) y validar las equivalencias de modelos.

---

## Bandeja de entrada

Ideas sin asignar a fase. Formato: `- (AAAA-MM-DD, origen) idea`.

- (2026-12-05, F2.1) En `scrapers/src/adapters/generic.ts`, `PRODUCT_SITEMAP_HINT` (`/item/`) encaja con cualquier URL que contenga «sitemap» (s-item-ap), así que no prioriza los sitemaps de producto. Inofensivo pero inútil; corregirlo como en `site-access.ts`.
- (2026-12-05, F2.1) Los motivos de la comprobación de accesibilidad solo están en español (la etiqueta sí está traducida).
- (2026-12-05, F2.1) La comprobación corre en el servidor del panel (Render) y la captura en GitHub Actions: con IPs distintas, una web podría bloquear a una y no a la otra. Vigilarlo con F2.4.
- (2026-12-01, reunión Mario) Usar una sola sociedad para todos los proyectos (Stripe, ingresos y Google Ads), pendiente de consultar con Claudia. Si se aprueba, revisar la cuenta de Stripe y los datos fiscales de Compete.

## Registro de decisiones

- 2026-12-01 · Entrada a 9 €/mes; 49 € con reseñas y anuncios; 99 € para agencias. (Reunión con Mario.)
- 2026-12-01 · GEO se aplaza hasta consolidar usuarios y planes. (Reunión con Mario.)
- 2026-12-05 · Accesibilidad de una web (F2.1): «accesible» si hay API pública (Shopify/WooCommerce) o una ficha con JSON-LD Product; «no accesible por captura directa» si hay desafío anti-bots o la home o las fichas responden 403/429/503; «solo vía Google Shopping» si la web responde pero no hay datos de producto legibles. El aviso no impide añadir la web: el usuario puede seguirla igualmente. (Claude, pendiente de revisar por Jaume.)
