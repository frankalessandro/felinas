-- Arnés mínimo de tests (sin pgTAP): aserciones que lanzan error al fallar y fixtures que crean datos
-- como postgres. scripts/db-test.sh lo carga una vez en la base desechable y corre cada *.test.sql
-- dentro de una transacción que se revierte, así un test no ensucia al siguiente.
--
-- Las fechas de los fixtures caen en el MES SIGUIENTE (planes y clases), para que los tests no
-- dependan del día en que corren: los planes son por mes calendario y vencen a fin de mes.

create schema test;
grant usage on schema test to public;

-- ---------------------------------------------------------------- aserciones
create function test.ok(p_cond boolean, p_name text) returns void
language plpgsql as $$
begin
  if p_cond is not true then
    raise exception 'FALLÓ: %', p_name;
  end if;
  raise notice 'ok - %', p_name;
end;
$$;

create function test.eq(p_got anyelement, p_want anyelement, p_name text) returns void
language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'FALLÓ: % (esperado %, obtenido %)', p_name, p_want, p_got;
  end if;
  raise notice 'ok - %', p_name;
end;
$$;

-- Ejecuta p_sql y exige que falle con ese hint (los códigos que lanzan las RPC: 'PLAN_FROZEN', etc.).
create function test.throws(p_sql text, p_hint text, p_name text) returns void
language plpgsql as $$
declare
  v_hint text;
  v_msg text;
begin
  begin
    execute p_sql;
  exception when others then
    get stacked diagnostics v_hint = pg_exception_hint, v_msg = message_text;
    if v_hint is distinct from p_hint then
      raise exception 'FALLÓ: % (hint esperado %, obtenido %: %)', p_name, p_hint, coalesce(v_hint, '-'), v_msg;
    end if;
    raise notice 'ok - %', p_name;
    return;
  end;
  raise exception 'FALLÓ: % (no lanzó error; se esperaba %)', p_name, p_hint;
end;
$$;

-- Igual, pero para errores de permisos de Postgres (RLS / grants), que no traen hint.
create function test.denied(p_sql text, p_name text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when insufficient_privilege then
    raise notice 'ok - %', p_name;
    return;
  end;
  raise exception 'FALLÓ: % (se esperaba permiso denegado)', p_name;
end;
$$;

-- ---------------------------------------------------------------- sesión
-- dev.login lee auth.users: primero se vuelve a postgres para poder cambiar de una persona a otra.
create function test.as_user(p_email text) returns uuid
language plpgsql as $$
begin
  perform dev.logout();
  return dev.login(p_email);
end;
$$;

create function test.as_postgres() returns void
language sql as $$ select dev.logout() $$;

create function test.uid(p_email text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(p_email)
$$;

-- ---------------------------------------------------------------- fixtures (security definer: sirven logueado o no)
create function test.next_month() returns date
language sql stable as $$
  select (date_trunc('month', (now() at time zone 'America/Bogota')::date) + interval '1 month')::date
$$;

-- Día p_day del mes siguiente a las 18:00 de Bogotá (+ p_hour_offset horas, para varias clases el mismo día).
create function test.next_month_at(p_day int, p_hour_offset int default 0) returns timestamptz
language sql stable as $$
  select ((test.next_month() + (p_day - 1)) + time '18:00' + make_interval(hours => p_hour_offset))
         at time zone 'America/Bogota'
$$;

-- Clase del tipo dado, dictada por la profe vinculada a profe@felinas.test.
create function test.make_session(
  p_class_type text, p_day int default 10, p_capacity int default 6,
  p_kind public.session_kind default 'group', p_hour_offset int default 0
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_type uuid;
  v_teacher uuid;
begin
  select id into v_type from public.class_types where name = p_class_type;
  if v_type is null then
    raise exception 'test.make_session: no existe el tipo de clase %', p_class_type;
  end if;
  select id into v_teacher from public.teachers where profile_id = test.uid('profe@felinas.test');
  insert into public.class_sessions (class_type_id, teacher_id, kind, starts_at, ends_at, capacity)
  values (v_type, v_teacher, p_kind, test.next_month_at(p_day, p_hour_offset),
          test.next_month_at(p_day, p_hour_offset) + interval '1 hour', p_capacity)
  returning id into v_id;
  return v_id;
end;
$$;

-- Plan del catálogo asignado a la alumna para el mes siguiente. Devuelve el id de student_plans.
create function test.give_plan(p_email text, p_plan text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_plan uuid;
  v_sp public.student_plans;
begin
  select id into v_plan from public.plans where name = p_plan and deleted_at is null;
  if v_plan is null then
    raise exception 'test.give_plan: no existe el plan %', p_plan;
  end if;
  v_sp := public._assign_plan_core(test.uid(p_email), v_plan, null, test.next_month(), null, null, null);
  return v_sp.id;
end;
$$;

create function test.booking_status(p_session uuid, p_email text) returns text
language sql stable security definer set search_path = '' as $$
  select status::text from public.bookings
  where session_id = p_session and student_id = test.uid(p_email) and status <> 'cancelled'
$$;

create function test.booking_id(p_session uuid, p_email text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.bookings
  where session_id = p_session and student_id = test.uid(p_email) and status <> 'cancelled'
$$;

create function test.classes_used(p_student_plan uuid) returns int
language sql stable security definer set search_path = '' as $$
  select classes_used from public.student_plans where id = p_student_plan
$$;

grant execute on all functions in schema test to public;
