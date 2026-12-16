-- Pagos: saldo = valor del plan − pagos no anulados; solo el admin registra o anula.
do $$
declare
  v_plan uuid;
  v_payment public.payments;
  v_price numeric;
begin
  v_plan := test.give_plan('alumna1@felinas.test', 'Alfa');
  select price into v_price from public.student_plans where id = v_plan;
  perform test.ok(v_price > 0, 'el plan asignado toma el precio del catálogo');

  perform test.as_user('alumna1@felinas.test');
  perform test.throws(
    format('select public.register_payment(%L, 1000, %L, %L)', test.uid('alumna1@felinas.test'), 'cash', v_plan),
    'FORBIDDEN', 'la alumna no registra pagos'
  );

  perform test.as_user('admin2@felinas.test');
  perform test.throws(
    format('select public.register_payment(%L, 0, %L, %L)', test.uid('alumna1@felinas.test'), 'cash', v_plan),
    'INVALID_AMOUNT', 'un pago de cero se rechaza'
  );
  v_payment := public.register_payment(test.uid('alumna1@felinas.test'), 50000, 'nequi', v_plan);
  perform test.eq((select balance from public.student_plan_balances where student_plan_id = v_plan), v_price - 50000, 'el abono baja el saldo');
  perform test.eq((select payment_status from public.student_plan_balances where student_plan_id = v_plan), 'partial', 'con abono el estado es parcial');

  perform test.throws(format('select public.void_payment(%L, %L)', v_payment.id, ''), 'REASON_REQUIRED', 'anular exige motivo');
  perform public.void_payment(v_payment.id, 'error de digitación');
  perform test.eq((select balance from public.student_plan_balances where student_plan_id = v_plan), v_price, 'el pago anulado no cuenta');
  perform test.throws(format('select public.void_payment(%L, %L)', v_payment.id, 'otra vez'), 'ALREADY_VOIDED', 'no se anula dos veces');

  perform public.register_payment(test.uid('alumna1@felinas.test'), v_price, 'cash', v_plan);
  perform test.eq((select payment_status from public.student_plan_balances where student_plan_id = v_plan), 'paid', 'con el valor completo queda pagado');

  -- la alumna ve su saldo, otra alumna no
  perform test.as_user('alumna1@felinas.test');
  perform test.eq((select count(*) from public.payments)::int, 2, 'la alumna ve sus pagos');
  perform test.as_user('alumna2@felinas.test');
  perform test.eq((select count(*) from public.payments)::int, 0, 'otra alumna no ve pagos ajenos');
  perform test.as_postgres();
end;
$$;
