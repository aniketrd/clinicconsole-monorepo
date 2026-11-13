-- Fixtures for scripts/db-test.sh's race tests. Committed so two connections can see them.
\i supabase/tests/_helpers.psql
select tests.setup();
select tests.new_session('s_full', 'd1', 0, 1::smallint);
select tests.new_session('s_one', 'd1');
select tests.new_session('s_two', 'd2');
select tests.new_session('s_block', 'd2', 2);
select tests.patient('p_' || n, 'Race Person ' || chr(96 + n) || chr(96 + n) || chr(96 + n), '98' || lpad(n::text, 8, '5')) from generate_series(1, 9) n;
select tests.book('a_done', 's_one', 'p_1');
select tests.do_as('staff', 'check_in', 'a_done');
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('s_one')));
select tests.book('a_checkin', 's_two', 'p_2');
select tests.book('a_ab', 's_one', 'p_3');
select tests.book('a_ba', 's_two', 'p_4');
select tests.put('block', tests.as_key('admin', format($$select (public.block_save(%L, '{1,2,3,4,5,6,7}'::smallint[], '15:00'::time, '16:00'::time, 'afternoon')).id$$, tests.id('d2')))::uuid);
select tests.put('s_kept', (select id from public.sessions where block_id = tests.id('block') and session_date = private.hospital_today(tests.id('a')) + 3));
select tests.as_key('owner', format('select public.member_make_owner(%L)', tests.id('m_admin')));
