-- Taroti · pagos con Stripe (conviven con los de Hotmart)

alter table public.accesos
  add column if not exists stripe_sub     text,
  add column if not exists stripe_cliente text;

create index if not exists accesos_stripe_cliente on public.accesos (stripe_cliente);

-- Copia de los avisos de Stripe que tocan Taroti (para revisar si algo falla)
create table if not exists public.eventos_stripe (
  id         bigserial primary key,
  recibido   timestamptz not null default now(),
  evento_id  text,
  tipo       text,
  email      text,
  resultado  text
);

alter table public.eventos_stripe enable row level security;
revoke all on public.eventos_stripe from anon, authenticated;
-- eventos_stripe: solo el servidor (service role)
