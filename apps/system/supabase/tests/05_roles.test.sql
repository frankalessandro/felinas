-- Roles: super admin vs admin, nadie se cambia a sí mismo, y qué ve cada rol (RLS).
do $$
begin
  perform test.eq((select is_super from public.profiles where email = 'admin@felinas.test'), true, 'admin@ es la super admin');
  perform test.eq((select is_super from public.profiles where email = 'admin2@felinas.test'), false, 'admin2@ es un admin normal');

  -- admin normal
  perform test.as_user('admin2@felinas.test');
  perform test.throws(format('select public.approve_user(%L, %L)', test.uid('pendiente@felinas.test'), 'admin'),
    'ONLY_SUPER_GRANTS_ADMIN', 'un admin normal no aprueba como admin');
  perform test.throws(format('update public.profiles set role = %L where id = %L', 'admin', test.uid('alumna1@felinas.test')),
    'ONLY_SUPER_GRANTS_ADMIN', 'un admin normal no da el rol admin editando el perfil');
  perform test.throws(format('select public.approve_user(%L, %L)', test.uid('admin@felinas.test'), 'student'),
    'ONLY_SUPER_MANAGES_ADMINS', 'un admin normal no le cambia el rol a la super admin');
  perform test.throws(format('update public.profiles set status = %L where id = %L', 'inactive', test.uid('admin@felinas.test')),
    'ONLY_SUPER_MANAGES_ADMINS', 'un admin normal no desactiva a otro admin');
  perform test.throws(format('update public.profiles set status = %L where id = %L', 'inactive', test.uid('admin2@felinas.test')),
    'CANNOT_CHANGE_SELF', 'nadie se desactiva a sí mismo');
  perform test.throws(format('update public.profiles set is_super = true where id = %L', test.uid('admin2@felinas.test')),
    'FORBIDDEN_PROFILE_FIELDS', 'nadie se hace super admin desde la app');
  perform test.denied('select * from public.super_admin_emails', 'la lista de super admins no se lee desde la app');
  perform test.eq((public.approve_user(test.uid('pendiente@felinas.test'), 'student')).status::text, 'active',
    'un admin normal sí aprueba alumnas');

  -- super admin
  perform test.as_user('admin@felinas.test');
  perform test.eq((public.approve_user(test.uid('alumna3@felinas.test'), 'admin')).role::text, 'admin', 'la super admin da el rol admin');
  perform test.eq((public.approve_user(test.uid('alumna3@felinas.test'), 'student')).role::text, 'student', 'la super admin quita el rol admin');
  perform test.throws(format('update public.profiles set is_super = false where id = %L', test.uid('admin@felinas.test')),
    'FORBIDDEN_PROFILE_FIELDS', 'la super admin no se quita el super');
  perform test.throws(format('select public.approve_user(%L, %L)', test.uid('admin@felinas.test'), 'student'),
    'CANNOT_DEMOTE_SELF', 'la super admin no se quita el rol admin');

  -- alumna
  perform test.as_user('alumna1@felinas.test');
  perform test.throws(format('update public.profiles set role = %L where id = %L', 'admin', test.uid('alumna1@felinas.test')),
    'FORBIDDEN_PROFILE_FIELDS', 'una alumna no se cambia el rol');
  perform test.eq((select count(*) from public.profiles)::int, 1, 'una alumna solo ve su propio perfil');
  perform test.throws(format('select public.approve_user(%L, %L)', test.uid('pendiente@felinas.test'), 'teacher'),
    'FORBIDDEN', 'una alumna no aprueba usuarios');
  perform test.as_postgres();
end;
$$;

-- Profe: ve contacto (nombre, celular, foto) solo de quienes reservaron en sus clases.
do $$
declare
  v_session uuid;
  v_contacts int;
begin
  perform test.give_plan('alumna1@felinas.test', 'Alfa');
  v_session := test.make_session('Hip Hop', 19);
  perform test.as_user('alumna1@felinas.test');
  perform public.book_session(v_session);

  perform test.as_user('profe@felinas.test');
  perform test.eq((select count(*) from public.profiles)::int, 1, 'el profe no lee perfiles ajenos');
  select count(*) into v_contacts
  from public.student_contacts(array[test.uid('alumna1@felinas.test'), test.uid('alumna2@felinas.test')]);
  perform test.eq(v_contacts, 1, 'el profe ve solo el contacto de quien reservó con él');
  perform test.eq((select count(*) from public.bookings where session_id = v_session)::int, 1, 'el profe ve las reservas de su clase');

  perform test.as_user('alumna2@felinas.test');
  select count(*) into v_contacts from public.student_contacts(array[test.uid('alumna1@felinas.test')]);
  perform test.eq(v_contacts, 0, 'una alumna no ve el contacto de otra');
  perform test.eq((select count(*) from public.bookings where session_id = v_session)::int, 0, 'una alumna no ve reservas ajenas');
  perform test.as_postgres();
end;
$$;
