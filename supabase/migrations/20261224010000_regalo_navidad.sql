-- Taroti · Regalo de Navidad: cada correo elige 1 regalo (siempre hay premio).
-- importe = centavos de USD que se descuentan del primer cobro del plan. Vale 48 horas.
create table if not exists public.regalo_navidad (
  email   text primary key,
  importe int not null,
  caduca  timestamptz not null,
  usado   boolean not null default false,
  creado  timestamptz not null default now()
);

alter table public.regalo_navidad enable row level security;
revoke all on public.regalo_navidad from anon, authenticated;
-- regalo_navidad: solo el servidor (service role)
