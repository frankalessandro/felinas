-- Reservas: cupo, lista de espera, promoción automática y validaciones de book_session.
do $$
declare
  v_session uuid;
  v_booking public.bookings;
begin
  perform test.give_plan('alumna1@felinas.test', 'Alfa');
  perform test.give_plan('alumna2@felinas.test', 'Alfa');
  perform test.give_plan('alumna3@felinas.test', 'Alfa');
  v_session := test.make_session('Hip Hop', 10, 2);

  -- cupo de 2: las dos primeras quedan reservadas, la tercera en lista de espera
  perform test.as_user('alumna1@felinas.test');
  v_booking := public.book_session(v_session);
  perform test.eq(v_booking.status::text, 'booked', 'la primera alumna queda reservada');
  perform test.throws(format('select public.book_session(%L)', v_session), 'ALREADY_BOOKED', 'no se puede reservar dos veces la misma clase');

  perform test.as_user('alumna2@felinas.test');
  perform public.book_session(v_session);

  perform test.as_user('alumna3@felinas.test');
  v_booking := public.book_session(v_session);
  perform test.eq(v_booking.status::text, 'waitlist', 'con el cupo lleno entra en lista de espera');
  perform test.eq(v_booking.waitlist_position, 1, 'queda primera en la lista de espera');

  perform test.as_postgres();
  perform test.eq((select booked_count from public.class_sessions where id = v_session), 2, 'el contador de la sesión cuenta solo reservadas');
  perform test.eq((select waitlist_count from public.class_sessions where id = v_session), 1, 'el contador de espera cuenta la lista');

  -- si una cancela, la de la lista sube sola
  perform test.as_user('alumna1@felinas.test');
  perform public.cancel_booking(test.booking_id(v_session, 'alumna1@felinas.test'));
  perform test.as_postgres();
  perform test.eq(test.booking_status(v_session, 'alumna3@felinas.test'), 'booked', 'al cancelar una, la lista de espera sube automáticamente');
  perform test.eq((select waitlist_count from public.class_sessions where id = v_session), 0, 'la lista de espera queda vacía');

  -- una alumna no cancela la reserva de otra
  perform test.as_user('alumna1@felinas.test');
  perform test.throws(
    format('select public.cancel_booking(%L)', test.booking_id(v_session, 'alumna2@felinas.test')),
    'FORBIDDEN', 'una alumna no puede cancelar la reserva de otra'
  );
  perform test.as_postgres();
end;
$$;

do $$
declare
  v_session uuid;
  v_private uuid;
  v_twerk uuid;
begin
  -- el bloque anterior (misma transacción) le dio un plan: se cancela para partir sin plan
  update public.student_plans set status = 'cancelled' where student_id = test.uid('alumna1@felinas.test');
  v_session := test.make_session('Hip Hop', 11);
  v_private := test.make_session('Personalizada Twerk', 11, 1, 'private', 2);

  -- sin plan no se reserva
  perform test.as_user('alumna1@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_session), 'NO_ACTIVE_PLAN', 'sin plan vigente no se puede reservar');
  perform test.as_postgres();

  -- un plan de Urbano no cubre Twerk
  perform test.give_plan('alumna1@felinas.test', 'Base');
  v_twerk := test.make_session('Twerk Recreativo', 11, 6, 'group', 4);
  perform test.as_user('alumna1@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_twerk), 'CLASS_TYPE_NOT_COVERED', 'el plan no cubre otro estilo');

  -- las personalizadas las agenda la academia
  perform test.throws(format('select public.book_session(%L)', v_private), 'SESSION_PRIVATE', 'una alumna no reserva una clase personalizada');

  -- clase cancelada
  perform test.as_postgres();
  update public.class_sessions set status = 'cancelled' where id = v_session;
  perform test.as_user('alumna1@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_session), 'SESSION_CANCELLED', 'no se reserva una clase cancelada');

  -- quien no es alumna activa no reserva
  perform test.as_user('pendiente@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_twerk), 'NOT_ACTIVE_STUDENT', 'una cuenta pendiente no puede reservar');
  perform test.as_user('admin2@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_twerk), 'NOT_ACTIVE_STUDENT', 'un admin no reserva como alumna');
  perform test.as_postgres();
end;
$$;
