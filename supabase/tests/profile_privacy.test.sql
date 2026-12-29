-- 個人資料只在接受邀請後才與組織共享（supabase/migrations/20261229150000_profile_privacy.sql）。先載入 _helpers.sql 再執行本檔。

do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_viewer uuid := pg_temp.add_member(v_org, 'viewer');
  v_person uuid := gen_random_uuid();
  v_email text := 'sql-test-person-' || gen_random_uuid() || '@example.test';
  v_read text := format('select to_jsonb(count(*)) from public.profiles where id = %L', v_person);
  v_write text := format('with changed as (update public.profiles set full_name = ''Changed'', phone = ''000'' where id = %L returning 1) select to_jsonb(count(*)) from changed', v_person);
begin
  insert into auth.users (id, aud, role, email, created_at, raw_user_meta_data)
  values (v_person, 'authenticated', 'authenticated', v_email, now() - interval '30 days',
    jsonb_build_object('full_name', 'Private Person', 'phone', '0911222333'));

  -- Invited by email, not accepted
  perform pg_temp.check(pg_temp.call_as(v_owner, format('select to_jsonb(public.add_existing_user_to_organization(%L, %L, %L))', v_email, v_org, 'viewer')) is not null,
    'an existing account can still be invited');
  perform pg_temp.check(pg_temp.call_as(v_owner, v_read)::int = 0, 'an invitee''s profile is hidden from the inviter');
  perform pg_temp.check(pg_temp.call_as(v_owner, v_write)::int = 0, 'an invitee''s profile can''t be changed by the inviter');
  perform pg_temp.check(pg_temp.call_as(v_owner, format('select to_jsonb(s) from public.get_organization_member_status(%L) s where s.user_id = %L', v_org, v_person))
      @> jsonb_build_object('is_pending', true, 'email', v_email), 'the member list still gets the invited email');
  perform pg_temp.check_raises_as(v_owner, format('select public.set_member_active(%L, %L, true)', v_org, v_person),
    '此成員尚未接受邀請', 'the inviter can''t activate the membership for the invitee');

  -- Accepted
  perform pg_temp.act_as(v_person);
  perform public.accept_organization_invitation(v_org);
  execute 'reset role';
  perform pg_temp.check(pg_temp.call_as(v_owner, v_read)::int = 1, 'an accepted member''s profile is visible');
  perform pg_temp.check(pg_temp.call_as(v_owner, v_write)::int = 1, 'an accepted member''s profile can be edited');
  perform pg_temp.check(pg_temp.call_as(v_viewer, v_write)::int = 0, 'a viewer can''t edit it');

  -- Deactivated: still listed, no longer editable
  perform pg_temp.act_as(v_owner);
  perform public.set_member_active(v_org, v_person, false);
  execute 'reset role';
  perform pg_temp.check(pg_temp.call_as(v_owner, v_read)::int = 1, 'a deactivated member stays visible');
  perform pg_temp.check(pg_temp.call_as(v_owner, v_write)::int = 0, 'a deactivated member''s profile can''t be edited');
  perform pg_temp.check(pg_temp.call_as(v_person, v_write)::int = 1, 'people can always edit their own profile');
end $$;

-- complete_user_invitation: only for a new account, and never writes the profile
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_old uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid();
begin
  insert into auth.users (id, aud, role, email, created_at, raw_user_meta_data) values
    (v_old, 'authenticated', 'authenticated', 'sql-test-' || v_old || '@example.test', now() - interval '2 hours', '{"full_name":"Old"}'),
    (v_new, 'authenticated', 'authenticated', 'sql-test-' || v_new || '@example.test', now(), '{"full_name":"New"}');

  perform pg_temp.check_raises_as(v_owner, format('select public.complete_user_invitation(%L, %L, %L, %L)', v_old, v_org, 'viewer', 'Changed'),
    '此帳號不是剛建立的帳號', 'an existing account can''t be added by its id');
  perform pg_temp.act_as(v_owner);
  perform public.complete_user_invitation(v_new, v_org, 'viewer', 'Changed', '000');
  execute 'reset role';
  perform pg_temp.check((select full_name = 'New' and phone is null from public.profiles where id = v_new), 'the new account''s profile is left as signed up');
  perform pg_temp.check(exists (select 1 from public.user_organizations where user_id = v_new and organization_id = v_org and accepted_at is null and not is_active),
    'the new account gets a pending membership');
  perform pg_temp.check(not has_function_privilege('anon', 'public.get_organization_member_status(uuid)', 'EXECUTE'), 'the member list stays closed to visitors');
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
