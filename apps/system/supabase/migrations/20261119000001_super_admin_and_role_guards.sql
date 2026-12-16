-- Super admin y guardas de rol (mismo esquema que el panel de Loirn).
--
--   super admin  = la cuenta oficial de la academia (oficial.felinas@gmail.com). Es la única que da o
--                  quita el rol admin y la única que puede modificar a otros administradores.
--   admin        = opera toda la academia igual que la super admin (agenda, asistencia, pagos, planes,
--                  aprobar profes y alumnas), pero no asigna admins ni modifica a otros admins.
--   profe/alumna = sin cambios, salvo que el profe ya no lee la fila completa de profiles.
--
-- Reemplaza el "desarrollador" (is_developer) de 20260929000002/10/11: ya no hay una cuenta que actúe
-- como alumna en producción ni que cuente en las analíticas. is_super solo lo cambia postgres.
-- Nadie se cambia a sí mismo el rol ni el estado.

-- ---------------------------------------------------------------- esquema
alter table public.profiles rename column is_developer to is_super;

-- admin_emails pasa a ser la lista de arranque de la super admin: solo la maneja postgres.
drop policy admin_emails_select on public.admin_emails;
drop policy admin_emails_insert on public.admin_emails;
drop policy admin_emails_update on public.admin_emails;
drop policy admin_emails_delete on public.admin_emails;
revoke all on public.admin_emails from authenticated;
alter table public.admin_emails drop column is_developer;
alter table public.admin_emails rename to super_admin_emails;

-- ---------------------------------------------------------------- helpers
create function public.is_super()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin' and p.is_super and p.status = 'active' and p.deleted_at is null
  );
$$;

create function public.is_student(p_profile_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_profile_id and p.role = 'student' and p.deleted_at is null
  );
$$;

revoke execute on function public.is_super() from public, anon;
grant execute on function public.is_super() to authenticated;
revoke execute on function public.is_student(uuid) from public, anon;
grant execute on function public.is_student(uuid) to authenticated;

-- ---------------------------------------------------------------- alta de usuario
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_super boolean;
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  v_super := exists (
    select 1 from public.super_admin_emails a where lower(a.email) = lower(new.email)
  );

  insert into public.profiles (id, email, full_name, avatar_url, role, status, is_super)
  values (
    new.id,
    new.email,
    coalesce(v_meta ->> 'full_name', v_meta ->> 'name'),
    coalesce(v_meta ->> 'avatar_url', v_meta ->> 'picture'),
    case when v_super then 'admin'::public.user_role else 'student'::public.user_role end,
    case when v_super then 'active'::public.profile_status else 'pending'::public.profile_status end,
    v_super
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger de super_admin_emails (solo postgres inserta): si la cuenta ya existe, queda super admin.
create or replace function public.promote_existing_admin()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
     set role = 'admin', status = 'active', is_super = true
   where lower(email) = lower(new.email);
  return new;
end;
$$;

-- ---------------------------------------------------------------- guardas de perfil
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_access_changed boolean :=
    new.role is distinct from old.role
    or new.status is distinct from old.status
    or new.deleted_at is distinct from old.deleted_at;
begin
  -- auth.uid() nulo = llamada interna (postgres / service_role)
  if v_uid is not null then
    if not public.is_admin() then
      if new.id is distinct from old.id
         or v_access_changed
         or new.email is distinct from old.email
         or new.created_at is distinct from old.created_at then
        raise exception 'No puedes modificar rol, estado ni correo de tu perfil'
          using errcode = '42501', hint = 'FORBIDDEN_PROFILE_FIELDS';
      end if;
    else
      if new.id = v_uid and v_access_changed then
        raise exception 'No puedes cambiar tu propio rol ni tu estado'
          using errcode = '42501', hint = 'CANNOT_CHANGE_SELF';
      end if;
      if not public.is_super() then
        if old.role = 'admin' and v_access_changed then
          raise exception 'Solo la super admin puede modificar a otro administrador'
            using errcode = '42501', hint = 'ONLY_SUPER_MANAGES_ADMINS';
        end if;
        if new.role = 'admin' and old.role is distinct from 'admin' then
          raise exception 'Solo la super admin puede dar el rol de administrador'
            using errcode = '42501', hint = 'ONLY_SUPER_GRANTS_ADMIN';
        end if;
      end if;
    end if;
    if new.is_super is distinct from old.is_super then
      raise exception 'No puedes modificar este campo del perfil'
        using errcode = '42501', hint = 'FORBIDDEN_PROFILE_FIELDS';
    end if;
    if coalesce(current_setting('app.profile_rpc', true), '') <> 'on'
       and (new.onboarded_at is distinct from old.onboarded_at
            or new.data_consent_at is distinct from old.data_consent_at
            or new.image_consent is distinct from old.image_consent
            or new.image_consent_at is distinct from old.image_consent_at) then
      raise exception 'Usa el formulario de perfil para cambiar estos datos'
        using errcode = '42501', hint = 'FORBIDDEN_PROFILE_FIELDS';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Un insert por API no crea super admins, ni admins si no lo hace la super, ni se salta el onboarding.
create or replace function public.protect_profile_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    if new.role = 'admin' and not public.is_super() then
      raise exception 'Solo la super admin puede dar el rol de administrador'
        using errcode = '42501', hint = 'ONLY_SUPER_GRANTS_ADMIN';
    end if;
    new.is_super := false;
    new.onboarded_at := null;
    new.data_consent_at := null;
    new.image_consent := null;
    new.image_consent_at := null;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- approve_user
-- Igual que antes, más: solo la super admin aprueba como admin o cambia a un admin existente.
-- (El trigger de profiles también lo impide; aquí es para devolver el error antes de tocar teachers.)
create or replace function public.approve_user(
  p_profile_id uuid, p_role public.user_role, p_teacher_id uuid default null
) returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_teacher public.teachers;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede aprobar usuarios' using hint = 'FORBIDDEN';
  end if;
  if p_profile_id = (select auth.uid()) and p_role <> 'admin' then
    raise exception 'No puedes quitarte el rol de administrador' using hint = 'CANNOT_DEMOTE_SELF';
  end if;
  if p_role = 'admin' and not public.is_super() then
    raise exception 'Solo la super admin puede dar el rol de administrador' using errcode = '42501', hint = 'ONLY_SUPER_GRANTS_ADMIN';
  end if;
  select * into v_profile from public.profiles where id = p_profile_id for update;
  if not found then
    raise exception 'El usuario no existe' using hint = 'PROFILE_NOT_FOUND';
  end if;
  if v_profile.role = 'admin' and v_profile.id <> (select auth.uid()) and not public.is_super() then
    raise exception 'Solo la super admin puede modificar a otro administrador' using errcode = '42501', hint = 'ONLY_SUPER_MANAGES_ADMINS';
  end if;

  if p_role = 'teacher' then
    if p_teacher_id is null then
      raise exception 'Selecciona el profesor a vincular' using hint = 'TEACHER_REQUIRED';
    end if;
    select * into v_teacher from public.teachers where id = p_teacher_id and deleted_at is null for update;
    if not found then
      raise exception 'El profesor no existe' using hint = 'TEACHER_NOT_FOUND';
    end if;
    if v_teacher.profile_id is not null and v_teacher.profile_id <> p_profile_id then
      raise exception 'El profesor ya está vinculado a otra cuenta' using hint = 'TEACHER_ALREADY_LINKED';
    end if;
    update public.teachers set profile_id = null
     where profile_id = p_profile_id and id <> p_teacher_id;
    update public.teachers set profile_id = p_profile_id where id = p_teacher_id;
  else
    update public.teachers set profile_id = null where profile_id = p_profile_id;
  end if;

  update public.profiles
     set role = p_role, status = 'active', deleted_at = null
   where id = p_profile_id
   returning * into v_profile;

  if v_profile.status = 'active' then
    perform public._notify(
      p_profile_id, 'account_approved', 'Tu cuenta fue aprobada',
      'Ya puedes ingresar a Felinas System.', null
    );
  end if;
  return v_profile;
end;
$$;

-- ---------------------------------------------------------------- reservas y planes: solo alumnas
-- Mismas funciones de 20260929000004 y 20260929000006, cambiando is_student_or_dev por is_student
-- y quitando la excepción del desarrollador en el tablero de membresías.
create or replace function public.book_session(p_session_id uuid)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session public.class_sessions;
  v_plan uuid;
  v_reason text;
  v_booked int;
  v_booking public.bookings;
  v_date date;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión' using hint = 'NOT_AUTHENTICATED';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = v_uid and status = 'active' and deleted_at is null
  ) or not public.is_student(v_uid) then
    raise exception 'Solo alumnas activas pueden reservar' using hint = 'NOT_ACTIVE_STUDENT';
  end if;

  select * into v_session from public.class_sessions where id = p_session_id for update;
  if not found then
    raise exception 'La clase no existe' using hint = 'SESSION_NOT_FOUND';
  end if;
  if v_session.status <> 'scheduled' then
    raise exception 'La clase fue cancelada' using hint = 'SESSION_CANCELLED';
  end if;
  if v_session.kind <> 'group' then
    raise exception 'Las clases personalizadas las agenda la academia' using hint = 'SESSION_PRIVATE';
  end if;
  if v_session.starts_at <= now() then
    raise exception 'La clase ya comenzó' using hint = 'SESSION_STARTED';
  end if;
  if exists (
    select 1 from public.bookings
    where session_id = p_session_id and student_id = v_uid and status <> 'cancelled'
  ) then
    raise exception 'Ya tienes una reserva en esta clase' using hint = 'ALREADY_BOOKED';
  end if;

  select l.o_plan_id, l.o_reason into v_plan, v_reason
  from public._plan_lookup(v_uid, v_session.class_type_id, v_session.starts_at, false) l;
  if v_plan is null then
    if v_reason = 'PLAN_FROZEN' then
      raise exception 'Tu plan está congelado' using hint = 'PLAN_FROZEN';
    elsif v_reason = 'CATEGORY_QUOTA_REACHED' then
      raise exception 'Alcanzaste el máximo de clases de esta categoría en tu plan' using hint = 'CATEGORY_QUOTA_REACHED';
    elsif v_reason = 'PLAN_LIMIT_REACHED' then
      raise exception 'Tu plan alcanzó su límite de clases' using hint = 'PLAN_LIMIT_REACHED';
    end if;
    v_date := (v_session.starts_at at time zone 'America/Bogota')::date;
    if not exists (
      select 1 from public.student_plans sp join public.plans pl on pl.id = sp.plan_id
      where sp.student_id = v_uid and sp.status = 'active' and not pl.is_private
        and sp.starts_on <= v_date and sp.expires_on >= v_date
        and sp.expires_on >= (now() at time zone 'America/Bogota')::date
    ) then
      raise exception 'No tienes un plan vigente para esta fecha' using hint = 'NO_ACTIVE_PLAN';
    elsif not exists (
      select 1 from public.student_plans sp join public.plans pl on pl.id = sp.plan_id
      join public.plan_class_types pct on pct.plan_id = pl.id
      where sp.student_id = v_uid and sp.status = 'active' and not pl.is_private
        and sp.starts_on <= v_date and sp.expires_on >= v_date
        and pct.class_type_id = v_session.class_type_id
    ) then
      raise exception 'Tu plan no incluye este tipo de clase' using hint = 'CLASS_TYPE_NOT_COVERED';
    else
      raise exception 'Tu plan alcanzó su límite de clases' using hint = 'PLAN_LIMIT_REACHED';
    end if;
  end if;

  select count(*) into v_booked from public.bookings
  where session_id = p_session_id and status = 'booked';

  if v_booked < v_session.capacity then
    insert into public.bookings (session_id, student_id, student_plan_id, status, created_by)
    values (p_session_id, v_uid, v_plan, 'booked', v_uid)
    returning * into v_booking;
  else
    insert into public.bookings (session_id, student_id, student_plan_id, status, waitlist_position, created_by)
    values (
      p_session_id, v_uid, v_plan, 'waitlist',
      coalesce((select max(waitlist_position) from public.bookings
                where session_id = p_session_id and status = 'waitlist'), 0) + 1,
      v_uid
    )
    returning * into v_booking;
  end if;
  return v_booking;
end;
$$;

create or replace function public.admin_add_student_to_session(
  p_session_id uuid, p_student_id uuid, p_student_plan_id uuid default null, p_force boolean default false
) returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session public.class_sessions;
  v_plan public.student_plans;
  v_plan_id uuid := p_student_plan_id;
  v_reason text;
  v_existing public.bookings;
  v_booking public.bookings;
  v_date date;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede hacer esto' using hint = 'FORBIDDEN';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_student_id and status = 'active' and deleted_at is null
  ) or not public.is_student(p_student_id) then
    raise exception 'La alumna no existe o no está activa' using hint = 'STUDENT_NOT_ACTIVE';
  end if;

  select * into v_session from public.class_sessions where id = p_session_id for update;
  if not found then
    raise exception 'La clase no existe' using hint = 'SESSION_NOT_FOUND';
  end if;
  if v_session.status <> 'scheduled' then
    raise exception 'La clase fue cancelada' using hint = 'SESSION_CANCELLED';
  end if;
  v_date := (v_session.starts_at at time zone 'America/Bogota')::date;

  if v_plan_id is not null then
    select * into v_plan from public.student_plans
    where id = v_plan_id and student_id = p_student_id;
    if not found then
      raise exception 'El plan no pertenece a la alumna' using hint = 'PLAN_NOT_FOUND';
    end if;
    if v_plan.status = 'cancelled' then
      raise exception 'El plan está cancelado' using hint = 'PLAN_CANCELLED';
    end if;
    if v_date > v_plan.expires_on or v_date < v_plan.starts_on then
      raise exception 'El plan no está vigente en la fecha de la clase' using hint = 'PLAN_EXPIRED';
    end if;
    if not p_force then
      v_reason := public._plan_reason(v_plan_id, v_session.class_type_id, v_session.starts_at);
      if v_reason = 'PLAN_FROZEN' then
        raise exception 'El plan está congelado' using hint = 'PLAN_FROZEN';
      elsif v_reason = 'CATEGORY_QUOTA_REACHED' then
        raise exception 'El plan alcanzó el máximo de clases de esta categoría' using hint = 'CATEGORY_QUOTA_REACHED';
      end if;
    end if;
  else
    select l.o_plan_id, l.o_reason into v_plan_id, v_reason
    from public._plan_lookup(p_student_id, v_session.class_type_id, v_session.starts_at, v_session.kind = 'private') l;
    if v_plan_id is null and not p_force then
      if v_reason = 'PLAN_FROZEN' then
        raise exception 'El plan de la alumna está congelado' using hint = 'PLAN_FROZEN';
      elsif v_reason = 'CATEGORY_QUOTA_REACHED' then
        raise exception 'El plan alcanzó el máximo de clases de esta categoría' using hint = 'CATEGORY_QUOTA_REACHED';
      end if;
    end if;
  end if;

  select * into v_existing from public.bookings
  where session_id = p_session_id and student_id = p_student_id and status <> 'cancelled'
  for update;
  if found then
    if v_existing.status = 'booked' then
      raise exception 'La alumna ya está reservada en esta clase' using hint = 'ALREADY_BOOKED';
    end if;
    update public.bookings
       set status = 'booked', waitlist_position = null, promoted_at = now(),
           student_plan_id = coalesce(v_plan_id, student_plan_id)
     where id = v_existing.id
     returning * into v_booking;
    perform public._renumber_waitlist(p_session_id);
  else
    insert into public.bookings (session_id, student_id, student_plan_id, status, created_by)
    values (p_session_id, p_student_id, v_plan_id, 'booked', v_uid)
    returning * into v_booking;
  end if;

  perform public._notify(
    p_student_id, 'booking_added', 'Te agregaron a una clase',
    'Quedaste inscrita en ' || public._session_label(p_session_id) || '.', p_session_id
  );
  return v_booking;
end;
$$;

create or replace function public._assign_plan_core(
  p_student_id uuid, p_plan_id uuid, p_starts_on date, p_month date,
  p_notes text, p_price numeric, p_created_by uuid
) returns public.student_plans
language plpgsql security definer set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_plan public.plans;
  v_m date;
  v_start date;
  v_exp date;
  v_row public.student_plans;
begin
  if not public.is_student(p_student_id) then
    raise exception 'La alumna no existe' using hint = 'STUDENT_NOT_FOUND';
  end if;
  select * into v_plan from public.plans where id = p_plan_id and active and deleted_at is null;
  if not found then
    raise exception 'El plan no existe o está inactivo' using hint = 'PLAN_NOT_FOUND';
  end if;
  if p_price is not null and p_price < 0 then
    raise exception 'El valor no puede ser negativo' using hint = 'INVALID_PRICE';
  end if;

  if p_month is not null then
    v_m := public._month_start(p_month);
    if v_m < public._month_start(v_today) then
      raise exception 'No se pueden asignar planes a un mes pasado' using hint = 'INVALID_MONTH';
    end if;
    v_start := case when v_m = public._month_start(v_today) then v_today else v_m end;
  else
    v_start := coalesce(p_starts_on, v_today);
  end if;

  v_exp := case when v_plan.validity = 'calendar_month'
                then public._month_end(v_start)
                else v_start + v_plan.duration_days end;

  insert into public.student_plans (
    student_id, plan_id, starts_on, expires_on, classes_total, price, notes, created_by
  ) values (
    p_student_id, p_plan_id, v_start, v_exp,
    case when v_plan.type = 'package' then v_plan.class_count end,
    coalesce(p_price, v_plan.price), p_notes, p_created_by
  )
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.admin_subscriptions_overview(p_month date default null)
returns table (
  student_id uuid, full_name text, avatar_url text, phone text, birth_date date,
  student_plan_id uuid, plan_id uuid, plan_name text,
  price numeric, paid numeric, balance numeric, payment_status text,
  classes_total int, classes_used int, classes_remaining int, expires_on date, is_frozen boolean,
  prev_student_plan_id uuid, prev_plan_id uuid, prev_plan_name text,
  last_payment_on date, last_attended_at timestamptz,
  bucket text,
  expired_not_renewed boolean, balance_due boolean, expiring_soon boolean, no_plan boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_start date := public._month_start(coalesce(p_month, (now() at time zone 'America/Bogota')::date));
  v_end date;
  v_prev_start date;
  v_prev_end date;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede ver este reporte' using hint = 'FORBIDDEN';
  end if;
  v_end := public._month_end(v_start);
  v_prev_end := v_start - 1;
  v_prev_start := public._month_start(v_prev_end);

  return query
  with cur as (
    select distinct on (sp.student_id)
           sp.id, sp.student_id, sp.plan_id, pl.name as plan_name, sp.price,
           sp.classes_total, sp.classes_used, sp.expires_on, sp.frozen_at, sp.status
    from public.student_plans sp
    join public.plans pl on pl.id = sp.plan_id
    where sp.status <> 'cancelled' and sp.starts_on <= v_end and sp.expires_on >= v_start
    order by sp.student_id, pl.is_private, sp.starts_on desc, sp.created_at desc
  ), prev as (
    select distinct on (sp.student_id)
           sp.id, sp.student_id, sp.plan_id, pl.name as plan_name
    from public.student_plans sp
    join public.plans pl on pl.id = sp.plan_id
    where sp.status <> 'cancelled' and sp.starts_on <= v_prev_end and sp.expires_on >= v_prev_start
    order by sp.student_id, pl.is_private, sp.starts_on desc, sp.created_at desc
  ), base as (
    select p.id as student_id, p.full_name, p.avatar_url, p.phone, p.birth_date,
           c.id as sp_id, c.plan_id, c.plan_name, c.price,
           coalesce((select sum(pm.amount) from public.payments pm
                      where pm.student_plan_id = c.id and pm.voided_at is null), 0) as paid,
           c.classes_total, c.classes_used, c.expires_on, (c.frozen_at is not null) as is_frozen,
           c.frozen_at, c.status,
           pv.id as prev_sp_id, pv.plan_id as prev_plan_id, pv.plan_name as prev_plan_name,
           (select max(pm.paid_on) from public.payments pm
             where pm.student_id = p.id and pm.voided_at is null) as last_payment_on,
           (select max(s.starts_at) from public.attendance a
              join public.class_sessions s on s.id = a.session_id
             where a.student_id = p.id and a.status = 'present') as last_attended_at
    from public.profiles p
    left join cur c on c.student_id = p.id
    left join prev pv on pv.student_id = p.id
    where p.status = 'active' and p.deleted_at is null
      and p.role = 'student'
  ), flagged as (
    select b.*,
      (b.sp_id is null and b.prev_sp_id is not null) as f_expired,
      (b.sp_id is not null and coalesce(b.price, 0) - b.paid > 0) as f_balance,
      (b.sp_id is not null and b.status = 'active' and b.frozen_at is null
        and b.expires_on >= v_today
        and ((b.expires_on - v_today) <= 5
             or (b.classes_total is not null and b.classes_total - b.classes_used <= 1))) as f_expiring,
      (b.sp_id is null and b.prev_sp_id is null) as f_noplan
    from base b
  )
  select f.student_id, f.full_name, f.avatar_url, f.phone, f.birth_date,
         f.sp_id, f.plan_id, f.plan_name,
         f.price, f.paid,
         case when f.sp_id is not null then coalesce(f.price, 0) - f.paid end,
         case
           when f.sp_id is null then null
           when coalesce(f.price, 0) = 0 then 'free'
           when f.paid >= f.price then 'paid'
           when f.paid > 0 then 'partial'
           else 'pending'
         end,
         f.classes_total, f.classes_used,
         case when f.classes_total is not null then greatest(f.classes_total - f.classes_used, 0) end,
         f.expires_on, f.is_frozen,
         f.prev_sp_id, f.prev_plan_id, f.prev_plan_name,
         f.last_payment_on, f.last_attended_at,
         case
           when f.f_expired then 'expired_not_renewed'
           when f.f_balance then 'balance_due'
           when f.f_expiring then 'expiring_soon'
           when f.f_noplan then 'no_plan'
           else 'ok'
         end,
         f.f_expired, f.f_balance, f.f_expiring, f.f_noplan
  from flagged f
  order by
    case
      when f.f_expired then 1 when f.f_balance then 2 when f.f_expiring then 3
      when f.f_noplan then 4 else 5
    end,
    f.full_name;
end;
$$;

drop function public.is_student_or_dev(uuid);

-- ---------------------------------------------------------------- profe: solo datos de contacto
-- El profe deja de leer la fila completa de profiles (fecha de nacimiento, correo, consentimientos).
-- Solo ve nombre, celular y foto de quienes reservaron en sus clases, a través de esta función.
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

create function public.student_contacts(p_ids uuid[])
returns table (id uuid, full_name text, phone text, avatar_url text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.full_name, p.phone, p.avatar_url
  from public.profiles p
  where p.id = any (p_ids) and p.deleted_at is null
    and (p.id = (select auth.uid()) or public.is_admin() or public.has_booking_in_teacher_session(p.id));
$$;

revoke execute on function public.student_contacts(uuid[]) from public, anon;
grant execute on function public.student_contacts(uuid[]) to authenticated;

-- ---------------------------------------------------------------- datos
-- La super admin es solo la cuenta oficial. Los demás admins (incluida la cuenta del desarrollador)
-- quedan como admins normales.
delete from public.super_admin_emails where lower(email) <> 'oficial.felinas@gmail.com';
insert into public.super_admin_emails (email) values ('oficial.felinas@gmail.com')
on conflict (email) do nothing;

update public.profiles set is_super = false
 where is_super and lower(email) <> 'oficial.felinas@gmail.com';
update public.profiles
   set role = 'admin', status = 'active', is_super = true
 where lower(email) = 'oficial.felinas@gmail.com';
