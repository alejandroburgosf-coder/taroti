-- Notificaciones de la app: una fila por móvil que aceptó recibir avisos
create table if not exists public.avisos_push (
  endpoint text primary key,
  email    text not null,
  p256dh   text not null,
  auth     text not null,
  creado   timestamptz not null default now()
);
create index if not exists avisos_push_email on public.avisos_push (email);
alter table public.avisos_push enable row level security;
revoke all on public.avisos_push from anon, authenticated;

-- Cuándo se avisó a la persona de que su meditación ya está en la app
alter table public.meditaciones add column if not exists avisada timestamptz;

-- Cada 10 minutos: avisa a quien ya tiene su meditación lista (el aviso solo sale una vez)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('meditaciones-avisos') where exists (select 1 from cron.job where jobname = 'meditaciones-avisos');
select cron.schedule(
  'meditaciones-avisos',
  '*/10 * * * *',
  $$ select net.http_post(
       url := 'https://placopgynhltjjogecwo.supabase.co/functions/v1/meditacion',
       headers := '{"content-type": "application/json"}'::jsonb,
       body := '{"accion": "tick"}'::jsonb
     ) $$
);
