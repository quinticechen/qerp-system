-- Tests for organization information (migration 20261221223257_organization_info.sql). Load _helpers.sql first.

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_org uuid;
  v_outsider uuid := gen_random_uuid();
  v_admin uuid;
  v_editor uuid;
  v_result jsonb;
  v_row public.organizations;
begin
  insert into auth.users (id, aud, role, email) values (v_owner, 'authenticated', 'authenticated', 'sql-test-' || v_owner || '@example.test');
  insert into public.organizations (name, owner_id) values ('SQL 組織資訊測試', v_owner) returning id into v_org;
  update public.organization_subscriptions set plan = 'pro', status = 'active', billing_period = 'month' where organization_id = v_org;
  v_admin := pg_temp.add_member(v_org, 'admin');
  v_editor := pg_temp.add_member(v_org, 'editor');

  -- Dry run: summary only, nothing written
  v_result := pg_temp.call_as(v_owner, format(
    'select public.update_organization_info(%L, %L::jsonb, true)', v_org,
    '{"address": "台北市中山區 1 號", "tax_id": "12345678"}'));
  perform pg_temp.check((v_result->>'dry_run')::boolean, 'dry run is flagged, got ' || v_result::text);
  perform pg_temp.check(jsonb_array_length(v_result->'summary'->'fields') = 2, 'dry run lists the two changed fields, got ' || v_result::text);
  perform pg_temp.check((select address is null from public.organizations where id = v_org), 'dry run writes nothing');

  -- Owner saves every field; values are trimmed
  v_result := pg_temp.call_as(v_owner, format(
    'select public.update_organization_info(%L, %L::jsonb)', v_org,
    '{"name": " 新名稱 ", "address": "台北市中山區 1 號", "phone": "02-1234-5678", "fax": "02-1234-5679", "tax_id": "12345678", "bank_account": "台灣銀行 中山分行 123-456-789"}'));
  select * into v_row from public.organizations where id = v_org;
  perform pg_temp.check(v_row.name = '新名稱' and v_row.address = '台北市中山區 1 號' and v_row.phone = '02-1234-5678'
    and v_row.fax = '02-1234-5679' and v_row.tax_id = '12345678' and v_row.bank_account = '台灣銀行 中山分行 123-456-789',
    'owner saves all fields, got ' || row_to_json(v_row)::text);

  -- Admin (canEditSystemSettings) can edit; an empty string clears a field; untouched keys stay
  perform pg_temp.call_as(v_admin, format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"fax": ""}'));
  select * into v_row from public.organizations where id = v_org;
  perform pg_temp.check(v_row.fax is null and v_row.phone = '02-1234-5678', 'admin clears fax and leaves phone');

  -- Editor (view only) is refused
  perform pg_temp.check_api_error_as(v_editor,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"phone": "1"}'),
    '42501', 'forbidden', 'editor cannot edit organization info');

  -- Validation
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"name": "  "}'),
    '22023', 'organization_name_required', 'name is required');
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"tax_id": "1234567"}'),
    '22023', 'invalid_tax_id', 'tax id must be 8 digits');
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"owner_id": "x"}'),
    '22023', 'unknown_field', 'unknown keys such as owner_id are refused');

  -- The owner of another organization, not a member here, is refused
  insert into auth.users (id, aud, role, email) values (v_outsider, 'authenticated', 'authenticated', 'sql-test-' || v_outsider || '@example.test');
  insert into public.organizations (name, owner_id) values ('SQL 其他組織', v_outsider);
  perform pg_temp.check_api_error_as(v_outsider,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"name": "x"}'),
    '42501', 'forbidden', 'an outsider cannot edit this organization');
  perform pg_temp.check((select name from public.organizations where id = v_org) = '新名稱', 'name unchanged after refusals');

  -- Anonymous callers cannot reach the function at all
  perform pg_temp.check(not has_function_privilege('anon', 'public.update_organization_info(uuid, jsonb, boolean)', 'execute'),
    'anon cannot execute the wrapper');
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
