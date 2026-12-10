-- Brote: contrato de datos (docs/plan.md). Todo ficticio: sin datos de NNA.

create table public.equipos (
  id smallint primary key,
  nombre text not null,
  programa text not null,
  nna int not null,
  meta_mes int not null check (meta_mes > 0)
);

create table public.registros (
  id bigint generated always as identity primary key,
  equipo_id smallint not null references public.equipos(id),
  tipo text not null check (tipo in ('visita','entrevista','taller','coordinacion')),
  fecha_intervencion date not null,
  creado_en timestamptz not null default now(),
  dias int,
  puntos int
);
create index registros_equipo_creado_idx on public.registros (equipo_id, creado_en);

-- Frescura: días entre la intervención y el registro (hora de Santiago).
create or replace function public.calcular_frescura()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.dias := (new.creado_en at time zone 'America/Santiago')::date - new.fecha_intervencion;
  if new.dias < 0 then
    raise exception 'La fecha de intervención no puede ser futura';
  elsif new.dias > 30 then
    raise exception 'La intervención tiene más de 30 días';
  end if;
  new.puntos := case
    when new.dias = 0 then 3
    when new.dias <= 2 then 2
    when new.dias <= 6 then 1
    else 0
  end;
  return new;
end;
$$;

create trigger registros_frescura
before insert on public.registros
for each row execute function public.calcular_frescura();

-- Resumen del mes en curso (mes de Santiago, según creado_en).
create view public.resumen_equipos with (security_invoker = true) as
select
  e.id as equipo_id,
  e.nombre,
  count(r.id)::int as registros_mes,
  count(r.id) filter (where r.dias = 0)::int as mismo_dia_mes,
  coalesce(sum(r.puntos), 0)::int as puntos_mes,
  least(100, round(coalesce(sum(r.puntos), 0) * 100.0 / (e.meta_mes * 3)))::int as salud
from public.equipos e
left join public.registros r
  on r.equipo_id = e.id
 and date_trunc('month', r.creado_en at time zone 'America/Santiago')
   = date_trunc('month', now() at time zone 'America/Santiago')
group by e.id, e.nombre, e.meta_mes;

-- RLS: lectura pública, anon solo inserta registros. Sin UPDATE/DELETE.
alter table public.equipos enable row level security;
alter table public.registros enable row level security;

create policy "equipos lectura" on public.equipos
  for select to anon, authenticated using (true);
create policy "registros lectura" on public.registros
  for select to anon, authenticated using (true);
create policy "registros alta" on public.registros
  for insert to anon, authenticated
  with check (fecha_intervencion <= (now() at time zone 'America/Santiago')::date);

-- anon solo puede escribir estas 3 columnas (no puede falsear creado_en/dias/puntos).
revoke insert, update, delete, truncate on public.equipos, public.registros from anon, authenticated;
grant insert (equipo_id, tipo, fecha_intervencion) on public.registros to anon, authenticated;

alter publication supabase_realtime add table public.registros;

-- Semilla ficticia. Norte ~75 % (225 pts), Sur ~35 % (105), Centro ~15 % (45).
insert into public.equipos (id, nombre, programa, nna, meta_mes) values
  (1, 'Equipo Norte', 'PPF', 25, 100),
  (2, 'Equipo Sur', 'PPF', 25, 100),
  (3, 'Equipo Centro', 'PPF', 25, 100);

-- (equipo, días de atraso, cantidad): repartidos en lo que va del mes.
insert into public.registros (equipo_id, tipo, fecha_intervencion, creado_en)
select s.equipo, (array['visita','entrevista','taller','coordinacion'])[1 + g % 4],
       (c.creado_en at time zone 'America/Santiago')::date - s.dias,
       c.creado_en
from (values (1,0,60),(1,1,20),(1,4,5),
             (2,0,20),(2,2,15),(2,5,15),
             (3,0,5),(3,1,10),(3,3,10)) as s(equipo, dias, n)
cross join lateral generate_series(1, s.n) g
cross join lateral (
  select now() - make_interval(
           days => g % greatest(1, extract(day from now() at time zone 'America/Santiago')::int - 1),
           mins => (g * 7) % 90) as creado_en
) c;
