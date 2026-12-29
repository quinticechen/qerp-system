-- Tests for the Demo Account (migration 20261229120000_demo_account.sql). Load _helpers.sql first.
-- protect_demo_sign_in and protect_demo_profile act on API and Auth server connections only (session_user), which this
-- script can't imitate: check them by signing in as the demo account (docs/requirements/DEMO_ACCOUNT.md §4).

do $$
declare
  other jsonb := pg_temp.seed_fixture();
  v_other_org uuid := (other->>'org_id')::uuid;
  v_owner uuid := gen_random_uuid();
  v_demo uuid := gen_random_uuid();
  v_org uuid;
  v_session uuid;
  v_count int;
  v_table text;
  v_ent jsonb;
begin
  delete from private.demo_accounts;
  insert into auth.users (id, aud, role, email) values
    (v_owner, 'authenticated', 'authenticated', 'sql-test-' || v_owner || '@example.test'),
    (v_demo, 'authenticated', 'authenticated', 'sql-test-' || v_demo || '@example.test');
  insert into public.organizations (name, owner_id) values ('SQL demo test', v_owner) returning id into v_org;
  update public.organization_subscriptions set status = 'active', activated_by = 'manual' where organization_id = v_org;
  insert into private.demo_accounts values (v_demo, v_org);
  insert into public.user_organizations (user_id, organization_id, role, is_active, accepted_at) values (v_demo, v_org, 'editor', true, now());
  -- The live demo may already use the fixed roll numbers
  update public.inventory_rolls set roll_number = 'moved-' || id where roll_number like 'HL-%';

  -- Sample data, twice: resetting removes what visitors added
  perform private.reset_demo_organization();
  perform pg_temp.call_as(v_demo, format('select public.create_customer(%L, ''Visitor Ltd'', ''Visitor'', ''07700 900999'')', v_org));
  perform pg_temp.check((select count(*) from public.customers where organization_id = v_org) = 6, 'the demo account can create data');
  perform private.reset_demo_organization();
  perform pg_temp.check((select count(*) from public.customers where organization_id = v_org) = 5, 'reset removes visitor data');
  perform pg_temp.check((select count(*) from public.orders where organization_id = v_org) = 8, 'eight sample orders');
  perform pg_temp.check((select count(*) from public.orders where organization_id = v_org and shipping_status = 'shipped') = 2, 'two sample orders are shipped');
  perform pg_temp.check((select count(*) from public.product_catalog where organization_id = v_org and is_low_stock) = 4, 'four colors are low on stock');
  perform pg_temp.check((select count(*) from public.customers where organization_id = v_other_org) = 1, 'reset leaves other organizations alone');

  -- Sees nothing of any other organization
  perform set_config('request.jwt.claims', json_build_object('sub', v_demo, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  foreach v_table in array array['customers', 'factories', 'orders', 'purchase_orders', 'inventories', 'shippings', 'warehouses',
    'products_new', 'product_groups', 'organization_subscriptions', 'record_audit_logs', 'user_organizations'] loop
    execute format('select count(*) from public.%I where organization_id <> %L', v_table, v_org) into v_count;
    perform pg_temp.check(v_count = 0, 'the demo account sees no other organization in ' || v_table);
  end loop;
  select count(*) into v_count from public.organizations;
  perform pg_temp.check(v_count = 1, 'one visible organization');
  select count(*) into v_count from public.profiles where id not in (v_demo, v_owner);
  perform pg_temp.check(v_count = 0, 'no other profiles');
  execute 'reset role';

  -- Can't leave the demo organization or act as its administrator
  perform pg_temp.check_api_error_as(v_demo, format('insert into public.organizations (name, owner_id) values (''mine'', %L)', v_demo),
    '55000', 'demo_account', 'the demo account cannot create an organization');
  begin
    insert into public.user_organizations (user_id, organization_id, role, is_active) values (v_demo, v_other_org, 'viewer', false);
    raise exception 'FAIL: the demo account was invited elsewhere';
  exception when sqlstate 'PGRST' then null;
  end;
  perform pg_temp.check_api_error_as(v_demo, format('select public.update_organization_info(%L, ''{"name":"x"}'')', v_org), '42501', 'forbidden', 'no organization settings');
  perform pg_temp.check_raises_as(v_demo, format('select public.add_existing_user_to_organization(''a@b.test'', %L, ''viewer'')', v_org), '權限不足', 'no invitations');
  perform pg_temp.check_raises_as(v_demo, format('select public.set_member_role(%L, %L, ''admin'')', v_org, v_demo), '', 'no role change');
  perform pg_temp.check_raises_as(v_demo, format('select public.delete_organization(%L, ''SQL demo test'')', v_org), '', 'no deleting the organization');
  perform pg_temp.check_raises_as(v_demo, format('select public.transfer_organization_ownership(%L, %L)', v_org, v_demo), '', 'no ownership transfer');
  perform pg_temp.check_raises_as(v_demo, 'select private.reset_demo_organization()', 'permission denied', 'clients cannot reset');
  perform pg_temp.check_raises_as(v_demo, 'select * from private.demo_accounts', 'permission denied', 'clients cannot read the list');
  begin
    insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at) values (gen_random_uuid(), v_demo, 'totp', 'unverified', now(), now());
    raise exception 'FAIL: a second factor was added';
  exception when insufficient_privilege then null;
  end;

  -- Deleting chats doesn't give Query messages back
  insert into public.query_sessions (user_id, organization_id) values (v_demo, v_org) returning id into v_session;
  insert into public.query_messages (session_id, role, content) values (v_session, 'user', 'hi');
  insert into public.query_traces (user_id, organization_id, session_id, status, latency_ms) values (v_demo, v_org, v_session, 'ok', 1), (v_demo, v_org, null, 'ok', 1);
  v_ent := pg_temp.call_as(v_demo, format('select public.get_organization_entitlement(%L)', v_org));
  perform pg_temp.check((v_ent->>'query_messages_used')::int = 2 and (v_ent->>'query_messages_per_month')::int = 100, 'answers count, got ' || v_ent::text);
  perform set_config('request.jwt.claims', json_build_object('sub', v_demo, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  delete from public.query_sessions where id = v_session;
  delete from public.query_traces where organization_id = v_org;
  execute 'reset role';
  v_ent := pg_temp.call_as(v_demo, format('select public.get_organization_entitlement(%L)', v_org));
  perform pg_temp.check((v_ent->>'query_messages_used')::int = 2, 'deleting the chat changes nothing, got ' || v_ent::text);
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
