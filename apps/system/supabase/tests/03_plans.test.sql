-- Límites del plan: cupo por categoría (Despierta = 3 Twerk + 1 Urbano), total de clases y congelación.
do $$
declare
  v_urbano_1 uuid;
  v_urbano_2 uuid;
  v_twerk uuid;
begin
  perform test.give_plan('alumna1@felinas.test', 'Despierta');
  v_urbano_1 := test.make_session('Hip Hop', 14);
  v_urbano_2 := test.make_session('Breaking', 15);
  v_twerk := test.make_session('Twerk Recreativo', 15, 6, 'group', 2);

  perform test.as_user('alumna1@felinas.test');
  perform public.book_session(v_urbano_1);
  perform test.throws(format('select public.book_session(%L)', v_urbano_2), 'CATEGORY_QUOTA_REACHED', 'Despierta permite solo 1 clase de Urbano');
  perform test.eq((public.book_session(v_twerk)).status::text, 'booked', 'con el cupo de Urbano lleno aún puede reservar Twerk');

  -- al cancelar la de Urbano se libera el cupo de la categoría
  perform public.cancel_booking(test.booking_id(v_urbano_1, 'alumna1@felinas.test'));
  perform test.eq((public.book_session(v_urbano_2)).status::text, 'booked', 'cancelar libera el cupo de la categoría');
  perform test.as_postgres();
end;
$$;

do $$
declare
  v_first uuid;
  v_second uuid;
begin
  perform test.give_plan('alumna2@felinas.test', 'Clase suelta Twerk');
  v_first := test.make_session('Twerk Recreativo', 16);
  v_second := test.make_session('Sexy Twerk', 17);

  perform test.as_user('alumna2@felinas.test');
  perform public.book_session(v_first);
  perform test.throws(format('select public.book_session(%L)', v_second), 'PLAN_LIMIT_REACHED', 'la clase suelta alcanza su límite con una reserva');
  perform test.as_postgres();
end;
$$;

do $$
declare
  v_plan uuid;
  v_session uuid;
begin
  v_plan := test.give_plan('alumna3@felinas.test', 'Alfa');
  v_session := test.make_session('Hip Hop', 18);

  perform test.as_user('alumna3@felinas.test');
  perform test.throws(format('select public.freeze_plan(%L)', v_plan), 'FORBIDDEN', 'la alumna no congela su plan');

  perform test.as_user('admin2@felinas.test');
  perform public.freeze_plan(v_plan, 'viaje');
  perform test.throws(format('select public.freeze_plan(%L)', v_plan), 'ALREADY_FROZEN', 'no se congela dos veces');

  perform test.as_user('alumna3@felinas.test');
  perform test.throws(format('select public.book_session(%L)', v_session), 'PLAN_FROZEN', 'con el plan congelado no se reserva');

  perform test.as_user('admin2@felinas.test');
  perform public.unfreeze_plan(v_plan);
  perform test.throws(format('select public.unfreeze_plan(%L)', v_plan), 'NOT_FROZEN', 'no se descongela un plan activo');

  perform test.as_user('alumna3@felinas.test');
  perform test.eq((public.book_session(v_session)).status::text, 'booked', 'al descongelar vuelve a reservar');
  perform test.as_postgres();
end;
$$;
