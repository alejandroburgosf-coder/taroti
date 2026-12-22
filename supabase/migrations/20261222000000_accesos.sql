-- Taroti · cuentas, accesos de pago y contenido protegido

-- Qué plan tiene cada correo y hasta cuándo
create table public.accesos (
  email        text not null,
  plan         text not null check (plan in ('circulo', 'familia', 'aquelarre')),
  estado       text not null default 'activo' check (estado in ('activo', 'cancelado', 'revocado')),
  hasta        timestamptz not null,
  hotmart_sub  text,
  actualizado  timestamptz not null default now(),
  primary key (email, plan)
);

-- Cada producto de Hotmart abre un plan durante N días por cada pago
create table public.productos_hotmart (
  producto_id  text primary key,
  plan         text not null check (plan in ('circulo', 'familia', 'aquelarre')),
  dias         int  not null
);

-- Copia de todo lo que avisa Hotmart (para revisar si algo falla)
create table public.eventos_hotmart (
  id           bigserial primary key,
  recibido     timestamptz not null default now(),
  evento       text,
  email        text,
  producto_id  text,
  resultado    text,
  datos        jsonb
);

-- Datos de la persona en la app
create table public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text,
  intereses  text[] not null default '{}',
  acepta_correos   boolean not null default false,
  acepto_terminos  timestamptz,
  mayor_de_edad    boolean not null default false,
  creado     timestamptz not null default now()
);

-- Contenido de pago: solo se entrega a quien tiene el plan
create table public.contenido (
  id     text primary key,
  plan   text not null check (plan in ('circulo', 'familia', 'aquelarre')),
  datos  jsonb not null
);

create function public.nivel_plan(p text) returns int
language sql immutable as $$
  select case p when 'circulo' then 1 when 'familia' then 2 when 'aquelarre' then 3 else 0 end
$$;

-- Nivel más alto que tiene ahora la persona conectada
create function public.mi_nivel() returns int
language sql stable security definer set search_path = public as $$
  select coalesce(max(public.nivel_plan(plan)), 0)
  from public.accesos
  where email = lower(auth.jwt() ->> 'email')
    and estado <> 'revocado'
    and hasta > now()
$$;

alter table public.accesos           enable row level security;
alter table public.productos_hotmart enable row level security;
alter table public.eventos_hotmart   enable row level security;
alter table public.perfiles          enable row level security;
alter table public.contenido         enable row level security;

create policy "ver mis accesos" on public.accesos
  for select to authenticated using (email = lower(auth.jwt() ->> 'email'));

create policy "ver mi perfil" on public.perfiles
  for select to authenticated using (id = auth.uid());
create policy "crear mi perfil" on public.perfiles
  for insert to authenticated with check (id = auth.uid());
create policy "cambiar mi perfil" on public.perfiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "contenido de mi plan" on public.contenido
  for select to authenticated using (public.mi_nivel() >= public.nivel_plan(plan));

-- productos_hotmart y eventos_hotmart: solo el servidor (service role)

revoke execute on function public.mi_nivel() from anon;

-- Cada persona puede borrar su cuenta desde la app (su perfil se borra con ella).
-- Los registros de pago (accesos) se guardan por obligación legal.
create function public.borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  delete from auth.users where id = auth.uid();
end
$$;
revoke execute on function public.borrar_mi_cuenta() from anon, public;
grant execute on function public.borrar_mi_cuenta() to authenticated;
