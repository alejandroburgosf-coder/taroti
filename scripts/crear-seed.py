# Crea supabase/seed.sql con el contenido de pago (NO se sube a GitHub).
# Lee ../contenido-privado/ y escribe el SQL. Uso: python3 scripts/crear-seed.py
import json, os
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
priv = os.path.join(raiz, '..', 'contenido-privado')
filas = []
for l in json.load(open(os.path.join(priv, 'arcanos-alma.json'))):
    filas.append((f"arcano-{l['numero']}", 'circulo', {'secciones': l['secciones'][1:]}))
for m in json.load(open(os.path.join(priv, 'meditaciones.json'))):
    filas.append((f"med-{m['id']}", m.get('plan', 'circulo'), {'vimeo': m['vimeo']}))
productos = json.load(open(os.path.join(priv, 'productos-hotmart.json')))
q = lambda s: "'" + s.replace("'", "''") + "'"
sql = ['-- Generado por scripts/crear-seed.py. No subir a GitHub.']
for i, p, d in filas:
    sql.append(f"insert into public.contenido (id, plan, datos) values ({q(i)}, {q(p)}, {q(json.dumps(d, ensure_ascii=False))}::jsonb) on conflict (id) do update set plan = excluded.plan, datos = excluded.datos;")
for p in productos:
    sql.append(f"insert into public.productos_hotmart (producto_id, plan, dias) values ({q(str(p['producto_id']))}, {q(p['plan'])}, {int(p['dias'])}) on conflict (producto_id) do update set plan = excluded.plan, dias = excluded.dias;")
open(os.path.join(raiz, 'supabase', 'seed.sql'), 'w').write('\n'.join(sql) + '\n')
print(len(filas), 'contenidos ·', len(productos), 'productos')
