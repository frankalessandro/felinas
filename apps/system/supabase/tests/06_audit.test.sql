-- Auditoría: los cambios sensibles quedan registrados con quién los hizo, y solo los admins lo leen.
do $$
declare
  v_admin uuid := test.uid('admin2@felinas.test');
  v_plan uuid;
  v_payment public.payments;
  v_session uuid;
begin
  perform test.as_user('admin2@felinas.test');
  perform public.approve_user(test.uid('pendiente@felinas.test'), 'student');
  perform test.eq(
    (select actor_id from public.audit_log where action = 'user.approved' and target_profile_id = test.uid('pendiente@felinas.test')),
    v_admin, 'aprobar una cuenta queda registrado con quién la aprobó'
  );

  perform public.approve_user(test.uid('pendiente@felinas.test'), 'teacher',
    (select id from public.teachers where profile_id is null and deleted_at is null limit 1));
  perform test.eq(
    (select details ->> 'to' from public.audit_log where action = 'user.role_changed' and target_profile_id = test.uid('pendiente@felinas.test')),
    'teacher', 'cambiar el rol queda registrado'
  );

  v_plan := test.give_plan('alumna1@felinas.test', 'Alfa');
  perform test.ok(exists (select 1 from public.audit_log where action = 'plan.assigned' and entity_id = v_plan), 'asignar un plan queda registrado');

  v_payment := public.register_payment(test.uid('alumna1@felinas.test'), 30000, 'cash', v_plan);
  perform public.void_payment(v_payment.id, 'duplicado');
  perform test.eq(
    (select details ->> 'reason' from public.audit_log where action = 'payment.voided' and entity_id = v_payment.id),
    'duplicado', 'anular un pago queda registrado con el motivo'
  );

  perform public.freeze_plan(v_plan);
  perform test.ok(exists (select 1 from public.audit_log where action = 'plan.frozen' and entity_id = v_plan), 'congelar queda registrado');

  v_session := test.make_session('Hip Hop', 20);
  perform public.cancel_session(v_session, 'profe enferma');
  perform test.eq(
    (select details ->> 'reason' from public.audit_log where action = 'session.cancelled' and entity_id = v_session),
    'profe enferma', 'cancelar una clase queda registrado'
  );

  perform test.denied('insert into public.audit_log (action) values (''falso'')', 'un admin no puede escribir el registro a mano');
  perform test.denied('delete from public.audit_log', 'un admin no puede borrar el registro');

  perform test.as_user('alumna1@felinas.test');
  perform test.eq((select count(*) from public.audit_log)::int, 0, 'una alumna no ve el registro');
  perform test.as_postgres();
end;
$$;
