-- Tests for organization logos (migration 20261221224425_organization_logo.sql). Load _helpers.sql first.

-- The bucket accepts only PNG and JPG up to 2 MB, and is public for reading
do $$
declare
  v_bucket storage.buckets;
begin
  select * into v_bucket from storage.buckets where id = 'organization-logos';
  perform pg_temp.check(v_bucket.public, 'bucket is public');
  perform pg_temp.check(v_bucket.file_size_limit = 2097152, 'bucket limit is 2 MB');
  perform pg_temp.check(v_bucket.allowed_mime_types @> array['image/png', 'image/jpeg']
    and cardinality(v_bucket.allowed_mime_types) = 2, 'bucket takes only PNG and JPG');
end $$;

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_outsider uuid := gen_random_uuid();
  v_org uuid;
  v_other_org uuid;
  v_editor uuid;
  v_admin uuid;
  v_path text;
  v_other_path text;
  v_result jsonb;
begin
  insert into auth.users (id, aud, role, email) values
    (v_owner, 'authenticated', 'authenticated', 'sql-test-' || v_owner || '@example.test'),
    (v_outsider, 'authenticated', 'authenticated', 'sql-test-' || v_outsider || '@example.test');
  insert into public.organizations (name, owner_id) values ('SQL 標誌測試', v_owner) returning id into v_org;
  insert into public.organizations (name, owner_id) values ('SQL 其他組織', v_outsider) returning id into v_other_org;
  update public.organization_subscriptions set plan = 'pro', status = 'active', billing_period = 'month' where organization_id = v_org;
  v_admin := pg_temp.add_member(v_org, 'admin');
  v_editor := pg_temp.add_member(v_org, 'editor');
  v_path := v_org || '/logo-1.png';
  v_other_path := v_other_org || '/logo-1.png';
  -- The Storage API sets this before it deletes; direct deletes are otherwise blocked by storage.protect_delete()
  perform set_config('storage.allow_delete_query', 'true', true);

  -- Storage policies: admin uploads into the organization's folder
  perform pg_temp.act_as(v_admin);
  insert into storage.objects (bucket_id, name, owner) values ('organization-logos', v_path, v_admin);
  reset role;
  perform pg_temp.check(exists (select 1 from storage.objects where bucket_id = 'organization-logos' and name = v_path), 'admin can upload');

  -- Editor (no canEditSystemSettings) and outsiders cannot upload or delete
  perform pg_temp.check_raises_as(v_editor,
    format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'organization-logos', v_org || '/editor.png'),
    'row-level security', 'editor cannot upload');
  perform pg_temp.check_raises_as(v_outsider,
    format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'organization-logos', v_org || '/outsider.png'),
    'row-level security', 'an outsider cannot upload into another organization');
  perform pg_temp.check_raises_as(v_owner,
    format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'organization-logos', 'not-a-uuid/logo.png'),
    'row-level security', 'files outside an organization folder are refused');
  perform pg_temp.act_as(v_editor);
  delete from storage.objects where bucket_id = 'organization-logos' and name = v_path;
  reset role;
  perform pg_temp.check(exists (select 1 from storage.objects where bucket_id = 'organization-logos' and name = v_path), 'editor cannot delete');

  -- API: the owner sets the uploaded logo
  v_result := pg_temp.call_as(v_owner, format('select public.update_organization_info(%L, %L::jsonb)', v_org,
    json_build_object('logo_path', v_path)));
  perform pg_temp.check((select logo_path from public.organizations where id = v_org) = v_path, 'logo path saved');
  perform pg_temp.check(v_result->'summary'->'fields' @> '[{"label": "組織標誌", "value": "（空白） → 新圖片"}]',
    'summary names the logo change, got ' || v_result::text);

  -- A path that was never uploaded, or that sits in another organization's folder, is refused
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, json_build_object('logo_path', v_org || '/missing.png')),
    '22023', 'invalid_logo', 'a missing file is refused');
  insert into storage.objects (bucket_id, name) values ('organization-logos', v_other_path);
  perform pg_temp.check_api_error_as(v_owner,
    format('select public.update_organization_info(%L, %L::jsonb)', v_org, json_build_object('logo_path', v_other_path)),
    '22023', 'invalid_logo', 'another organization''s file is refused');

  -- Editing other fields keeps the logo; "" removes it
  perform pg_temp.call_as(v_owner, format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"phone": "02-1"}'));
  perform pg_temp.check((select logo_path from public.organizations where id = v_org) = v_path, 'other edits keep the logo');
  perform pg_temp.call_as(v_admin, format('select public.update_organization_info(%L, %L::jsonb)', v_org, '{"logo_path": ""}'));
  perform pg_temp.check((select logo_path from public.organizations where id = v_org) is null, 'admin removes the logo');

  -- Admin deletes the old file
  perform pg_temp.act_as(v_admin);
  delete from storage.objects where bucket_id = 'organization-logos' and name = v_path;
  reset role;
  perform pg_temp.check(not exists (select 1 from storage.objects where bucket_id = 'organization-logos' and name = v_path), 'admin can delete');
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
