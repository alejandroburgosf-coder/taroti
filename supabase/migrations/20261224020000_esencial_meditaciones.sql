-- Taroti · Plan Esencial (197 USD cada 3 meses) y meditaciones personalizadas

-- 1) El plan «esencial» (nivel 2: incluye el Círculo)
alter table public.accesos drop constraint if exists accesos_plan_check;
alter table public.accesos add constraint accesos_plan_check check (plan in ('circulo', 'familia', 'esencial', 'aquelarre'));
alter table public.productos_hotmart drop constraint if exists productos_hotmart_plan_check;
alter table public.productos_hotmart add constraint productos_hotmart_plan_check check (plan in ('circulo', 'familia', 'esencial', 'aquelarre'));
alter table public.contenido drop constraint if exists contenido_plan_check;
alter table public.contenido add constraint contenido_plan_check check (plan in ('circulo', 'familia', 'esencial', 'aquelarre'));

-- Cuándo empezó el plan (para abrir las lecciones día a día)
alter table public.accesos add column if not exists inicio timestamptz;

create or replace function public.nivel_plan(p text) returns int
language sql immutable as $$
  select case p when 'circulo' then 1 when 'familia' then 2 when 'esencial' then 2 when 'aquelarre' then 3 else 0 end
$$;

-- Inicio del Esencial de la persona conectada (null si no lo tiene)
create or replace function public.mi_inicio_esencial() returns timestamptz
language sql stable security definer set search_path = public as $$
  select min(coalesce(inicio, actualizado))
  from public.accesos
  where email = lower(auth.jwt() ->> 'email') and plan = 'esencial' and estado <> 'revocado' and hasta > now()
$$;
revoke execute on function public.mi_inicio_esencial() from public, anon;
grant execute on function public.mi_inicio_esencial() to authenticated;

-- Las lecciones del Esencial llevan datos.dia: se abren ese día contando desde la compra.
-- Quien tiene un plan mayor (Aquelarre) las ve todas.
drop policy if exists "contenido de mi plan" on public.contenido;
create policy "contenido de mi plan" on public.contenido
  for select to authenticated using (
    public.mi_nivel() >= public.nivel_plan(plan)
    and (
      plan <> 'esencial'
      or (datos ->> 'dia') is null
      or public.mi_nivel() >= 3
      or public.mi_inicio_esencial() + make_interval(days => (datos ->> 'dia')::int) <= now()
    )
  );

-- 2) Meditaciones personalizadas: una por cada periodo pagado del Esencial
create table if not exists public.meditaciones (
  id           uuid primary key default gen_random_uuid(),
  email        text not null,
  periodo      text not null,          -- p. ej. sub_xxx:1767225600 (inicio del trimestre pagado)
  respuestas   jsonb not null,
  estado       text not null default 'pendiente'
               check (estado in ('pendiente', 'guion', 'voz', 'revision', 'error')),
  guion        text,
  partes       int not null default 0, -- trozos de audio ya grabados
  audio        text,                   -- ruta en el almacén «meditaciones»
  error        text,
  intentos     int not null default 0,
  aprobada     timestamptz,            -- cuando Alejandro la aprueba
  publicar_en  timestamptz,            -- desde cuándo la ve la persona
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now(),
  unique (email, periodo)
);
alter table public.meditaciones enable row level security;
revoke all on public.meditaciones from anon, authenticated;
-- meditaciones: solo el servidor (service role). La app las pide a la función «meditacion».

-- 3) Almacén privado de audios (solo se entregan con enlaces firmados que caducan)
insert into storage.buckets (id, name, public)
values ('meditaciones', 'meditaciones', false)
on conflict (id) do nothing;
