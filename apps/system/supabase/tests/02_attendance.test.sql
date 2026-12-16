-- Consumo de clases: solo "asistió" descuenta, corregir la marca devuelve la clase y solo el admin marca.
do $$
declare
  v_plan uuid;
  v_session uuid;
  v_booking uuid;
begin
  v_plan := test.give_plan('alumna1@felinas.test', 'Base');
  v_session := test.make_session('Hip Hop', 12);

  perform test.as_user('alumna1@felinas.test');
  perform public.book_session(v_session);
  v_booking := test.booking_id(v_session, 'alumna1@felinas.test');
  perform test.eq(test.classes_used(v_plan), 0, 'reservar no descuenta clases');

  -- solo el admin marca asistencia
  perform test.throws(format('select public.mark_attendance(%L, %L)', v_booking, 'present'), 'FORBIDDEN', 'la alumna no marca su asistencia');
  perform test.as_user('profe@felinas.test');
  perform test.throws(format('select public.mark_attendance(%L, %L)', v_booking, 'present'), 'FORBIDDEN', 'el profe no marca asistencia');

  perform test.as_user('admin2@felinas.test');
  perform public.mark_attendance(v_booking, 'absent');
  perform test.eq(test.classes_used(v_plan), 0, 'faltar no descuenta');

  perform public.mark_attendance(v_booking, 'present');
  perform test.eq(test.classes_used(v_plan), 1, 'asistió descuenta una clase');

  perform public.mark_attendance(v_booking, 'present');
  perform test.eq(test.classes_used(v_plan), 1, 'marcar asistió dos veces no descuenta doble');

  perform public.mark_attendance(v_booking, 'absent');
  perform test.eq(test.classes_used(v_plan), 0, 'corregir a faltó devuelve la clase');

  perform public.mark_attendance(v_booking, 'present');
  perform public.cancel_booking(v_booking);
  perform test.eq(test.classes_used(v_plan), 0, 'cancelar una reserva con asistencia devuelve la clase');
  perform test.as_postgres();
end;
$$;

-- Plan agotado: no se puede marcar asistencia más allá del total de clases.
do $$
declare
  v_plan uuid;
  v_first uuid;
  v_second uuid;
begin
  v_plan := test.give_plan('alumna2@felinas.test', 'Clase suelta Urbano');
  v_first := test.make_session('Hip Hop', 13);
  v_second := test.make_session('Breaking', 13, 6, 'group', 2);

  -- el admin la agrega a las dos clases forzando (por ejemplo, una clase de cortesía)
  perform test.as_user('admin2@felinas.test');
  perform public.admin_add_student_to_session(v_first, test.uid('alumna2@felinas.test'), v_plan);
  perform public.admin_add_student_to_session(v_second, test.uid('alumna2@felinas.test'), v_plan, true);
  perform public.mark_attendance(test.booking_id(v_first, 'alumna2@felinas.test'), 'present');
  perform test.eq(test.classes_used(v_plan), 1, 'la clase suelta se consume');
  perform test.throws(
    format('select public.mark_attendance(%L, %L)', test.booking_id(v_second, 'alumna2@felinas.test'), 'present'),
    'PLAN_EXHAUSTED', 'un plan agotado no permite descontar otra clase'
  );
  perform test.as_postgres();
end;
$$;
