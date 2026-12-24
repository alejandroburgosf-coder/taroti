-- Directos del Esencial trimestral: un enlace de Meet distinto para cada lunes.
-- Solo lo lee la función «meditacion» (service role) y lo entrega a quien tenga el trimestral, cerca de la hora.
create table if not exists public.directos (
  id uuid primary key default gen_random_uuid(),
  empieza timestamptz not null unique,
  enlace text not null,
  evento text,
  creado timestamptz not null default now()
);
alter table public.directos enable row level security;
revoke all on public.directos from anon, authenticated;
