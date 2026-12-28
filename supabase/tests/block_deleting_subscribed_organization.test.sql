-- Tests for migration 20261228150000_block_deleting_subscribed_organization.sql. Load _helpers.sql first.

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_org uuid;
  v_delete text;
begin
  insert into auth.users (id, aud, role, email) values (v_owner, 'authenticated', 'authenticated', 'sql-test-' || v_owner || '@example.test');
  insert into public.organizations (name, owner_id) values ('SQL 訂閱刪除測試', v_owner) returning id into v_org;
  v_delete := format('select public.delete_organization(%L, %L)', v_org, 'SQL 訂閱刪除測試');

  update public.organization_subscriptions set plan = 'pro', status = 'active', billing_period = 'month', stripe_subscription_id = 'sub_test_' || v_org
  where organization_id = v_org;
  perform pg_temp.check_api_error_as(v_owner, v_delete, '55000', 'subscription_renews', 'a renewing subscription blocks deletion');
  perform pg_temp.check_api_error_as(v_owner, format('update public.organizations set is_active = false where id = %L', v_org),
    '55000', 'subscription_renews', 'the table refuses it too');
  update public.organization_subscriptions set status = 'past_due' where organization_id = v_org;
  perform pg_temp.check_api_error_as(v_owner, v_delete, '55000', 'subscription_renews', 'Stripe is still retrying the charge');

  -- Other changes to the organization still work
  update public.organizations set phone = '02-1234-5678' where id = v_org;

  update public.organization_subscriptions set status = 'active', cancel_at_period_end = true where organization_id = v_org;
  perform pg_temp.act_as(v_owner);
  perform public.delete_organization(v_org, 'SQL 訂閱刪除測試');
  reset role;
  perform pg_temp.check((select not is_active from public.organizations where id = v_org), 'a cancelled subscription allows deletion');
end $$;

do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
