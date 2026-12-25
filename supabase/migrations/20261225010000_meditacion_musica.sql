-- Música binaural de fondo de cada meditación (clave de la pista en el bucket «musica»)
alter table public.meditaciones add column if not exists musica text;
insert into storage.buckets (id, name, public) values ('musica', 'musica', false) on conflict (id) do nothing;
