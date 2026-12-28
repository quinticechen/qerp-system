-- Tests for the Default Locale (migration 20261228070000_organization_default_locale.sql). Load _helpers.sql first.

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_org uuid;
  v_admin uuid;
  v_editor uuid;
  v_result jsonb;
  v_row public.organizations;
  v_refused boolean := false;
begin
  insert into auth.users (id, aud, role, email) values (v_owner, 'authenticated', 'authenticated', 'sql-test-' || v_owner || '@example.test');
  insert into public.organizations (name, owner_id, phone) values ('SQL 預設語言測試', v_owner, '02-1234-5678') returning id into v_org;
  update public.organization_subscriptions set plan = 'pro', status = 'active', billing_period = 'month' where organization_id = v_org;
  v_admin := pg_temp.add_member(v_org, 'admin');
  v_editor := pg_temp.add_member(v_org, 'editor');

  perform pg_temp.check((select default_locale from public.organizations where id = v_org) = 'zh-TW', 'a new organization starts in zh-TW');

  -- Dry run: summary with language names, nothing written
  v_result := pg_temp.call_as(v_owner, format('select public.update_organization_info(%L, %L::jsonb, true)', v_org, '{"default_locale": "en"}'));
  perform pg_temp.check(jsonb_array_length(v_result->'summary'->'fields') = 1 and v_result::text like '%English%',
    'dry run lists only the language, got ' || v_result::text);
  perform pg_temp.check((select default_locale from public.organizations where id = v_org) = 'zh-TW', 'dry run writes nothing');

  -- Admin (canEditSystemSettings) can change it; the other fields stay
  perform pg_temp.call_as(v_admin, format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"default_locale": "en"}'));
  select * into v_row from public.organizations where id = v_org;
  perform pg_temp.check(v_row.default_locale = 'en' and v_row.phone = '02-1234-5678', 'admin changes only the language');

  -- An edit of another field leaves the language alone
  perform pg_temp.call_as(v_owner, format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"phone": "02-0000-0000"}'));
  perform pg_temp.check((select default_locale from public.organizations where id = v_org) = 'en', 'editing the phone keeps the language');

  -- The change is in the edit history
  perform pg_temp.check(exists (select 1 from public.record_audit_logs
    where table_name = 'organizations' and record_id = v_org and action = 'UPDATE' and 'default_locale' = any(changed_fields)),
    'the language change is recorded');

  -- Refusals
  perform pg_temp.check_api_error_as(v_editor,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"default_locale": "zh-TW"}'),
    '42501', 'forbidden', 'editor cannot change the language');
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"default_locale": "xx"}'),
    '22023', 'invalid_locale', 'an unsupported language is refused');
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"default_locale": ""}'),
    '22023', 'invalid_locale', 'the language cannot be cleared');

  -- The owner may update the table directly (RLS), so the constraint guards it too
  begin
    update public.organizations set default_locale = 'xx' where id = v_org;
  exception when check_violation then
    v_refused := true;
  end;
  perform pg_temp.check(v_refused, 'the table refuses an unsupported language');
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
