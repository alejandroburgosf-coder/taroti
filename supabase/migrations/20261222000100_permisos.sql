-- Permisos explícitos: la seguridad real la dan las políticas RLS.
revoke all on public.accesos, public.productos_hotmart, public.eventos_hotmart, public.perfiles, public.contenido from anon, authenticated;
grant select on public.accesos to authenticated;
grant select, insert, update on public.perfiles to authenticated;
grant select on public.contenido to authenticated;
revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
revoke execute on function public.mi_nivel() from public, anon;
grant execute on function public.mi_nivel() to authenticated;
