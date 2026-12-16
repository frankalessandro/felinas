-- Registro de auditoría: quién hizo qué con cuentas, planes, pagos y clases.
-- Lo escriben triggers (no las RPC), así queda registrado igual venga el cambio de una RPC o de un
-- update directo del admin. actor_id = auth.uid() (nulo = cambio interno: cron, migración, postgres).
-- Solo los admins lo leen; nadie lo escribe ni lo edita desde la app.

create table public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_profile_id uuid references public.profiles (id) on delete set null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb
);

create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_target_idx on public.audit_log (target_profile_id, created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id);

alter table public.audit_log enable row level security;
create policy audit_log_select on public.audit_log for select to authenticated
using ((select public.is_admin()));
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

create function public._audit(p_action text, p_target uuid, p_entity uuid, p_details jsonb)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, target_profile_id, entity_id, details)
  values ((select auth.uid()), p_action, p_target, p_entity, coalesce(p_details, '{}'::jsonb));
$$;
revoke execute on function public._audit(text, uuid, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- cuentas
create function public.audit_profiles()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.status = 'pending' and new.status = 'active' then
    perform public._audit('user.approved', new.id, new.id, jsonb_build_object('role', new.role));
  else
    if new.role is distinct from old.role then
      perform public._audit('user.role_changed', new.id, new.id, jsonb_build_object('from', old.role, 'to', new.role));
    end if;
    if new.status is distinct from old.status then
      perform public._audit('user.status_changed', new.id, new.id, jsonb_build_object('from', old.status, 'to', new.status));
    end if;
  end if;
  if old.deleted_at is null and new.deleted_at is not null then
    perform public._audit('user.deleted', new.id, new.id, '{}'::jsonb);
  end if;
  return null;
end;
$$;

create trigger profiles_audit
  after update of role, status, deleted_at on public.profiles
  for each row execute function public.audit_profiles();

-- ---------------------------------------------------------------- pagos
create function public.audit_payments()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public._audit('payment.registered', new.student_id, new.id, jsonb_build_object(
      'amount', new.amount, 'method', new.method, 'student_plan_id', new.student_plan_id, 'paid_on', new.paid_on
    ));
  elsif old.voided_at is null and new.voided_at is not null then
    perform public._audit('payment.voided', new.student_id, new.id, jsonb_build_object(
      'amount', new.amount, 'method', new.method, 'reason', new.void_reason
    ));
  end if;
  return null;
end;
$$;

create trigger payments_audit
  after insert or update of voided_at on public.payments
  for each row execute function public.audit_payments();

-- ---------------------------------------------------------------- planes de alumnas
create function public.audit_student_plans()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_plan_name text;
begin
  select name into v_plan_name from public.plans where id = new.plan_id;
  if tg_op = 'INSERT' then
    perform public._audit('plan.assigned', new.student_id, new.id, jsonb_build_object(
      'plan', v_plan_name, 'price', new.price, 'starts_on', new.starts_on, 'expires_on', new.expires_on
    ));
    return null;
  end if;
  if old.frozen_at is null and new.frozen_at is not null then
    perform public._audit('plan.frozen', new.student_id, new.id, jsonb_build_object('plan', v_plan_name));
  elsif old.frozen_at is not null and new.frozen_at is null then
    perform public._audit('plan.unfrozen', new.student_id, new.id, jsonb_build_object(
      'plan', v_plan_name, 'days', new.frozen_days - old.frozen_days, 'expires_on', new.expires_on
    ));
  end if;
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    perform public._audit('plan.cancelled', new.student_id, new.id, jsonb_build_object('plan', v_plan_name));
  end if;
  if new.price is distinct from old.price then
    perform public._audit('plan.price_changed', new.student_id, new.id, jsonb_build_object(
      'plan', v_plan_name, 'from', old.price, 'to', new.price
    ));
  end if;
  return null;
end;
$$;

create trigger student_plans_audit
  after insert or update of frozen_at, status, price on public.student_plans
  for each row execute function public.audit_student_plans();

-- ---------------------------------------------------------------- clases canceladas
create function public.audit_class_sessions()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    perform public._audit('session.cancelled', null, new.id, jsonb_build_object(
      'class', (select name from public.class_types where id = new.class_type_id),
      'starts_at', new.starts_at, 'reason', new.cancel_reason, 'booked', new.booked_count
    ));
  end if;
  return null;
end;
$$;

create trigger class_sessions_audit
  after update of status on public.class_sessions
  for each row execute function public.audit_class_sessions();

revoke execute on function public.audit_profiles() from public, anon, authenticated;
revoke execute on function public.audit_payments() from public, anon, authenticated;
revoke execute on function public.audit_student_plans() from public, anon, authenticated;
revoke execute on function public.audit_class_sessions() from public, anon, authenticated;
