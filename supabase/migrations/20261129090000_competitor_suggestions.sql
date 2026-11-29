-- Caché de competidores sugeridos en el alta (DataForSEO Labs competitors_domain): una consulta por web y país cada 30 días.
create table public.competitor_suggestions (
  domain text not null,
  country text not null,
  items jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (domain, country)
);
alter table public.competitor_suggestions enable row level security;
