begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();
select tests.new_session('s', 'd1');
select tests.patient('p', 'Ramesh Patil');
select tests.patient('p2', 'Geeta Joshi', '9822223333');
select tests.book('ap', 's', 'p');
select tests.book('ap2', 's', 'p2');
select tests.do_as('staff', 'check_in', 'ap');
select tests.do_as('staff', 'check_in', 'ap2');
select tests.as_key('doctor', format('select public.call_next(%L)', tests.id('s')));

-- Display role
select is(tests.as_key('display', format('select count(*) from public.%I', t)), '0', 'display reads nothing from ' || t)
  from unnest(array['hospitals', 'hospital_members', 'doctors', 'invites', 'audit_log', 'schedule_blocks', 'sessions', 'patients', 'appointments', 'appointment_events', 'consultation_notes']) t;
select is(tests.as_key('display', format('select public.session_queue(%L)', tests.id('s'))), 'not_allowed', 'display can''t read the queue');
select is(tests.as_key('display', format('select public.today_summary(%L)', tests.id('a'))), 'not_allowed', 'display can''t read the summary');
select is(tests.as_key('display', format('select public.check_in(%L)', tests.id('ap'))), 'not_allowed', 'display can''t act');
select is(tests.as_key('display', $$select public.display_board()->'sessions'->0->>'now_serving'$$), '1', 'display_board shows now serving, finding its own hospital');
select is(tests.as_key('display', format($$select public.display_board(%L)->'sessions'->0->>'doctor_name'$$, tests.id('a'))), 'Dr Meera', 'with the doctor''s name');
select is(tests.as_key('display', format($$select public.display_board(%L)->'sessions'->0->'next_tokens'->>0$$, tests.id('a'))), '2', 'and the next tokens');
select is(tests.as_key('staff', format($$select public.display_board(%L)->'sessions'->0->>'waiting'$$, tests.id('a'))), '1', 'staff can open it too');
select ok(tests.as_key('display', 'select public.display_board()') !~ 'Ramesh|Geeta|patient', 'no patient data on the board');
select is(tests.as_key('owner_b', format('select public.display_board(%L)', tests.id('a'))), 'not_allowed', 'another hospital is refused');

-- Live updates. Realtime makes each day's partition once a client connects, and without
-- one realtime.send only warns. scripts/realtime-check.mjs is the real end-to-end test.
create function tests.live() returns boolean language sql stable as $$
  select (select relkind = 'r' from pg_class where oid = 'realtime.messages'::regclass)
      or to_regclass('realtime.messages_' || to_char(now() at time zone 'utc', 'YYYY_MM_DD')) is not null
$$;
create function tests.when_live(p_tap text) returns text language sql as
  $$ select case when tests.live() then p_tap else skip('no realtime partition today; run scripts/realtime-check.mjs', 1) end $$;

select tests.when_live(ok((select count(*) from realtime.messages where topic = 'h:' || tests.id('a') || ':session:' || tests.id('s')) > 0 or not tests.live(), 'changes reach the session channel'));
select tests.when_live(ok((select count(*) from realtime.messages where topic = 'h:' || tests.id('a') || ':today') > 0 or not tests.live(), 'and the today channel'));
select tests.when_live(is((select array_agg(k order by k) from (select distinct jsonb_object_keys(payload) k from realtime.messages where topic like '%:session:%') x), case when tests.live() then array['id', 'session_id', 'status', 'token'] end, 'payloads carry ids, status and token only'));
select ok((select count(*) from realtime.messages where payload::text ~ 'Ramesh|Geeta') = 0, 'never names');

-- Channel rules: realtime.topic() reads this setting
create function tests.can_join(p_key text, p_topic text) returns text language sql as $$
  select set_config('realtime.topic', p_topic, true);
  select tests.as_key(p_key, $q$select count(*) > 0 from realtime.messages$q$);
$$;
select tests.when_live(is(tests.can_join('staff', 'h:' || tests.id('a') || ':today'), (tests.live())::text, 'staff join today'));
select tests.when_live(is(tests.can_join('staff', 'h:' || tests.id('a') || ':session:' || tests.id('s')), (tests.live())::text, 'staff join a session'));
select is(tests.can_join('owner_b', 'h:' || tests.id('a') || ':today'), 'false', 'another hospital can''t join');
select is(tests.can_join('owner_b', 'h:' || tests.id('a') || ':session:' || tests.id('s')), 'false', 'or its sessions');
select tests.when_live(is(tests.can_join('display', 'h:' || tests.id('a') || ':today'), (tests.live())::text, 'display joins today'));
select is(tests.can_join('display', 'h:' || tests.id('a') || ':session:' || tests.id('s')), 'false', 'display can''t join a session channel');
select ok(tests.as_key('staff', format($q$insert into realtime.messages (topic, extension, payload, event) values ('h:%s:today', 'broadcast', '{}', 'x')$q$, tests.id('a'))) <> '(null)', 'apps can''t send fake updates');

-- Files
insert into storage.objects (bucket_id, name) values
  ('hospital-logos', tests.id('a') || '/logo.png'),
  ('verification-docs', tests.id('a') || '/licence.pdf');
select is(tests.as_key('staff', $q$select count(*) from storage.objects where bucket_id = 'hospital-logos'$q$), '1', 'members read logos');
select is(tests.as_key('owner_b', 'select count(*) from storage.objects'), '0', 'another hospital sees no files');
select is(tests.as_key('display', 'select count(*) from storage.objects'), '0', 'display sees no files');
select is(tests.as_key('staff', $q$select count(*) from storage.objects where bucket_id = 'verification-docs'$q$), '0', 'staff can''t read verification docs');
select is(tests.as_key('admin', $q$select count(*) from storage.objects where bucket_id = 'verification-docs'$q$), '1', 'admins read verification docs');
select is(tests.as_key('owner', format($q$insert into storage.objects (bucket_id, name) values ('hospital-logos', '%s/new.png') returning name$q$, tests.id('a'))), tests.id('a') || '/new.png', 'owners upload');
select ok(tests.as_key('staff', format($q$insert into storage.objects (bucket_id, name) values ('hospital-logos', '%s/x.png') returning name$q$, tests.id('a'))) like '%row-level security%', 'staff can''t upload');
select ok(tests.as_key('owner_b', format($q$insert into storage.objects (bucket_id, name) values ('hospital-logos', '%s/x.png') returning name$q$, tests.id('a'))) like '%row-level security%', 'nor another hospital');
-- Supabase also blocks direct SQL deletes on storage tables with its own trigger.
select ok(tests.as_key('owner', format($q$with d as (delete from storage.objects where name like '%s/%%' returning 1) select count(*) from d$q$, tests.id('a'))) in ('0', 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'), 'files aren''t deleted from the app');
select is((select count(*)::int from storage.buckets where id in ('hospital-logos', 'verification-docs') and not public and file_size_limit = 5242880), 2, 'buckets are private and limited to 5 MB');

-- End to end: book, check in, call, done, follow-up
select tests.new_session('e', 'd2');
select tests.new_session('e2', 'd2', 1);
select tests.patient('ep', 'End Toend', '9822224444');
select tests.book('ea', 'e', 'ep');
select is(tests.do_as('staff', 'check_in', 'ea'), 'checked_in', 'reception checks in');
select is(tests.as_key('doctor2', format('select (public.call_next(%L)).id', tests.id('e'))), tests.id('ea')::text, 'the doctor calls next');
select is(tests.do_as('doctor2', 'mark_done', 'ea'), 'completed', 'the doctor finishes');
select ok(tests.as_key('staff', format('select (public.book_appointment(%L, %L, gen_random_uuid(), null, %L)).id', tests.id('e2'), tests.id('ep'), tests.id('ea'))) ~ '^[0-9a-f-]{36}$', 'reception books the follow-up');
select is((select string_agg(action, ',' order by id) from public.appointment_events where appointment_id = tests.id('ea')), 'book,check_in,call_next,done', 'the history is complete');
select tests.when_live(ok((select count(*) from realtime.messages where payload ->> 'id' = tests.id('ea')::text) >= 8 or not tests.live(), 'each change went out on both channels'));
select * from finish();
rollback;
