-- 自動產生（build-run.sh），請勿手動修改。
-- 結果為 "ALL TESTS PASSED" 代表通過；"FAIL: ..." 或其他錯誤代表未通過。
-- 最後一定會丟出例外，整批 SQL 會回滾，不會留下任何變更。

-- ===== migration: 20261229150000_profile_privacy.sql
-- A person's profile is shared with an organization only after they accept its invitation.
--
-- Anyone can create an organization and invite any email address. The profile policies used to accept every
-- membership row, pending invitations included, so inviting someone was enough to read and overwrite their name and
-- phone. complete_user_invitation could also overwrite them for any user id.
-- Rules: docs/PERMISSIONS.md §4

-- Reading needs an accepted membership; deactivated members stay visible so they can be enabled again
alter policy "Org members with canViewUsers can view member profiles" on public.profiles
  using (exists (
    select 1 from public.user_organizations uo
    where uo.user_id = profiles.id
      and uo.accepted_at is not null
      and private.user_has_organization_permission(auth.uid(), uo.organization_id, 'canViewUsers')
  ));

-- Editing needs a current member
alter policy "Org members with canEditUsers can update member profiles" on public.profiles
  using (exists (
    select 1 from public.user_organizations uo
    where uo.user_id = profiles.id
      and uo.accepted_at is not null
      and uo.is_active
      and private.user_has_organization_permission(auth.uid(), uo.organization_id, 'canEditUsers')
  ))
  with check (exists (
    select 1 from public.user_organizations uo
    where uo.user_id = profiles.id
      and uo.accepted_at is not null
      and uo.is_active
      and private.user_has_organization_permission(auth.uid(), uo.organization_id, 'canEditUsers')
  ));

-- Only for the account the inviter has just signed up. handle_new_user already stored its name and phone, so the
-- profile is no longer written; _full_name and _phone stay in the signature for existing callers.
create or replace function private.complete_user_invitation(
  _user_id uuid,
  _organization_id uuid,
  _role text,
  _full_name text default null,
  _phone text default null
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not public.user_has_organization_permission(auth.uid(), _organization_id, 'canCreateUsers') then
    raise exception '權限不足，無法將使用者加入此組織' using errcode = '42501';
  end if;

  if _role is null or _role not in ('admin', 'editor', 'viewer') then
    raise exception '指定的角色無效' using errcode = '22023';
  end if;

  -- Existing accounts are invited by email (add_existing_user_to_organization); an id alone must not reveal an email
  if not exists (
    select 1 from auth.users where id = _user_id and created_at > now() - interval '1 hour'
  ) then
    raise exception '此帳號不是剛建立的帳號，請改用電子郵件邀請' using errcode = '22023';
  end if;

  insert into public.user_organizations
    (user_id, organization_id, is_active, accepted_at, role, invited_by, invited_at)
  values (_user_id, _organization_id, false, null, _role, auth.uid(), now());

  insert into public.user_operation_logs (operator_id, target_user_id, operation_type, operation_details)
  values (
    auth.uid(), _user_id, 'invite',
    jsonb_build_object('organization_id', _organization_id, 'role', _role)
  );
end;
$function$;

-- The member list shows invitees by the email they were invited with, now that their profile is hidden.
-- A new return column needs the functions to be recreated, with the same grants.
drop function public.get_organization_member_status(uuid);
drop function private.get_organization_member_status(uuid);

create function private.get_organization_member_status(_organization_id uuid)
returns table(user_id uuid, is_pending boolean, invited_at timestamptz, email_confirmed boolean, email text)
language sql
stable
security definer
set search_path to 'public', 'auth'
as $function$
  select au.id, (uo.accepted_at is null), uo.invited_at, (au.email_confirmed_at is not null), au.email::text
  from auth.users au
  join public.user_organizations uo on uo.user_id = au.id
  where uo.organization_id = _organization_id
    and public.user_has_organization_permission(auth.uid(), _organization_id, 'canViewUsers');
$function$;

create function public.get_organization_member_status(_organization_id uuid)
returns table(user_id uuid, is_pending boolean, invited_at timestamptz, email_confirmed boolean, email text)
language sql
stable
set search_path to ''
as $function$select * from private.get_organization_member_status($1)$function$;

revoke all on function private.get_organization_member_status(uuid) from public, anon;
revoke all on function public.get_organization_member_status(uuid) from public, anon;
grant execute on function private.get_organization_member_status(uuid) to authenticated, service_role;
grant execute on function public.get_organization_member_status(uuid) to authenticated, service_role;

-- ===== _helpers.sql
-- SQL 測試共用工具。
-- 每支測試腳本都在單一交易內執行，並以例外結束（通過時為 'ALL TESTS PASSED'），
-- 因此這裡建立的任何資料都不會被提交到資料庫。

-- Raise a FAIL exception when the condition does not hold
create or replace function pg_temp.check(condition boolean, description text)
returns void language plpgsql as $$
begin
  if condition is distinct from true then
    raise exception 'FAIL: %', description;
  end if;
end $$;

-- Switch the current transaction to an authenticated user so RLS and auth.uid() apply
create or replace function pg_temp.act_as(user_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- Create a throwaway user plus an organization with one document of every kind:
-- order -> purchase order -> inventory batch (1 roll of 100kg) -> shipping (40kg from that roll)
create or replace function pg_temp.seed_fixture()
returns jsonb language plpgsql as $$
declare
  fx jsonb := '{}';
  v_user uuid := gen_random_uuid();
  v_org uuid;
  v_customer uuid;
  v_product uuid;
  v_product2 uuid;
  v_order uuid;
  v_order_product uuid;
  v_factory uuid;
  v_po uuid;
  v_po_item uuid;
  v_warehouse uuid;
  v_inventory uuid;
  v_roll uuid;
  v_shipping uuid;
  v_shipping_item uuid;
begin
  insert into auth.users (id, aud, role, email)
  values (v_user, 'authenticated', 'authenticated', 'sql-test-' || v_user || '@example.test');

  insert into public.organizations (name, owner_id) values ('SQL 測試組織', v_user) returning id into v_org;
  -- New organizations start 'pending' with one seat (20261116171234_billing_subscriptions.sql);
  -- fixtures run on an active Pro plan so tests can add members.
  if to_regclass('public.organization_subscriptions') is not null then
    execute 'update public.organization_subscriptions set plan = ''pro'', status = ''active'', billing_period = ''month'' where organization_id = $1' using v_org;
  end if;
  insert into public.customers (name, organization_id) values ('測試客戶', v_org) returning id into v_customer;
  insert into public.products_new (name, user_id, organization_id) values ('測試棉布-' || v_user, v_user, v_org) returning id into v_product;
  insert into public.products_new (name, user_id, organization_id) values ('測試麻布-' || v_user, v_user, v_org) returning id into v_product2;

  insert into public.orders (order_number, customer_id, user_id, organization_id)
  values ('TEST', v_customer, v_user, v_org) returning id into v_order;
  insert into public.order_products (order_id, product_id, quantity, unit_price)
  values (v_order, v_product, 100, 10) returning id into v_order_product;

  insert into public.factories (name, organization_id) values ('測試工廠', v_org) returning id into v_factory;
  insert into public.purchase_orders (factory_id, user_id, organization_id)
  values (v_factory, v_user, v_org) returning id into v_po;
  insert into public.purchase_order_relations (purchase_order_id, order_id) values (v_po, v_order);
  insert into public.purchase_order_items (purchase_order_id, product_id, ordered_quantity, unit_price)
  values (v_po, v_product, 100, 5) returning id into v_po_item;

  insert into public.warehouses (name, organization_id) values ('測試倉', v_org) returning id into v_warehouse;
  insert into public.inventories (purchase_order_id, factory_id, user_id, organization_id)
  values (v_po, v_factory, v_user, v_org) returning id into v_inventory;
  insert into public.inventory_rolls (inventory_id, product_id, warehouse_id, roll_number, quantity, current_quantity)
  values (v_inventory, v_product, v_warehouse, 'T-' || v_user, 100, 100) returning id into v_roll;

  insert into public.shippings (order_id, customer_id, total_shipped_quantity, total_shipped_rolls, user_id, organization_id)
  values (v_order, v_customer, 40, 1, v_user, v_org) returning id into v_shipping;
  insert into public.shipping_items (shipping_id, inventory_roll_id, shipped_quantity)
  values (v_shipping, v_roll, 40) returning id into v_shipping_item;
  update public.inventory_rolls set current_quantity = 60 where id = v_roll;

  fx := jsonb_build_object(
    'user_id', v_user, 'org_id', v_org, 'customer_id', v_customer,
    'product_id', v_product, 'product2_id', v_product2,
    'order_id', v_order, 'order_product_id', v_order_product,
    'factory_id', v_factory, 'po_id', v_po, 'po_item_id', v_po_item,
    'warehouse_id', v_warehouse, 'inventory_id', v_inventory, 'roll_id', v_roll,
    'shipping_id', v_shipping, 'shipping_item_id', v_shipping_item
  );
  return fx;
end $$;

-- Run a statement as the given user and require it to fail with a message containing `expected`.
-- The failed statement's subtransaction is rolled back, so later checks see the data unchanged.
create or replace function pg_temp.check_raises_as(user_id uuid, statement text, expected text, description text)
returns void language plpgsql as $$
declare
  v_error text;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    execute statement;
    execute 'reset role';
  exception when others then
    v_error := sqlerrm;
  end;
  execute 'reset role';

  if v_error is null then
    raise exception 'FAIL: % (no error raised)', description;
  end if;
  if position(expected in v_error) = 0 then
    raise exception 'FAIL: % (wrong error: %)', description, v_error;
  end if;
end $$;

-- Add a user to an organization as an active member with the given role ('admin', 'editor' or 'viewer'),
-- bypassing RLS and the membership trigger (test setup runs as the database owner)
create or replace function pg_temp.add_member(org_id uuid, member_role text)
returns uuid language plpgsql as $$
declare
  v_user uuid := gen_random_uuid();
begin
  insert into auth.users (id, aud, role, email)
  values (v_user, 'authenticated', 'authenticated', 'sql-test-' || v_user || '@example.test');
  insert into public.user_organizations (user_id, organization_id, is_active, accepted_at, role)
  values (v_user, org_id, true, now(), member_role);
  return v_user;
end $$;

-- Run a statement as the given user and require it to fail with the business-API error contract
-- (docs/API.md §2.3): the given SQLSTATE and HINT code
create or replace function pg_temp.check_api_error_as(user_id uuid, statement text, expected_state text, expected_hint text, description text)
returns void language plpgsql as $$
declare
  v_state text;
  v_hint text;
  v_message text;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    execute statement;
    execute 'reset role';
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate, v_hint = pg_exception_hint, v_message = message_text;
  end;
  execute 'reset role';

  -- Business APIs raise through api_fail(): SQLSTATE PGRST with the real code, hint and message as JSON
  if v_state = 'PGRST' then
    v_hint := v_message::json->>'hint';
    v_state := v_message::json->>'code';
    v_message := v_message::json->>'message';
  end if;

  if v_state is null then
    raise exception 'FAIL: % (no error raised)', description;
  end if;
  if v_state <> expected_state or coalesce(v_hint, '') <> expected_hint then
    raise exception 'FAIL: % (got % / % / %)', description, v_state, coalesce(v_hint, 'no hint'), v_message;
  end if;
end $$;

-- Run a statement as the given user and return its single jsonb result
create or replace function pg_temp.call_as(user_id uuid, statement text)
returns jsonb language plpgsql as $$
declare
  v_result jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  execute statement into v_result;
  execute 'reset role';
  return v_result;
end $$;

-- ===== test: profile_privacy.test.sql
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


-- ===== test: signup_profile_phone.test.sql
-- 註冊時寫入電話（supabase/migrations/20261009163659_signup_profile_phone.sql）。先載入 _helpers.sql 再執行本檔。

-- An invited sign-up keeps its phone on the profile; completing the invitation leaves no extra profile edit
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_admin uuid := pg_temp.add_member(v_org, 'admin');
  v_user uuid := gen_random_uuid();
begin
  insert into auth.users (id, aud, role, email, created_at, raw_user_meta_data)
  values (v_user, 'authenticated', 'authenticated', 'sql-test-' || v_user || '@example.test', now(),
    jsonb_build_object('full_name', '王小美', 'phone', '0912345678'));

  perform pg_temp.check((select full_name = '王小美' and phone = '0912345678' from public.profiles where id = v_user),
    'the profile is created with the name and phone from sign-up');

  perform pg_temp.act_as(v_admin);
  perform public.complete_user_invitation(v_user, v_org, 'editor', '王小美', '0912345678');
  execute 'reset role';

  perform pg_temp.check(not exists (select 1 from public.record_audit_logs where table_name = 'profiles' and record_id = v_user and action = 'UPDATE'),
    'completing the invitation adds no profile edit to the history');
  perform pg_temp.check(exists (select 1 from public.record_audit_logs where table_name = 'user_organizations' and parent_id = v_user and action = 'INSERT'),
    'the membership is in the user''s history');
  perform pg_temp.check(not has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE'),
    'the trigger function stays closed to clients');
end $$;

-- A sign-up without a phone leaves it empty
do $$
declare
  v_user uuid := gen_random_uuid();
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data)
  values (v_user, 'authenticated', 'authenticated', 'sql-test-' || v_user || '@example.test', jsonb_build_object('phone', ' '));
  perform pg_temp.check((select phone is null from public.profiles where id = v_user), 'a blank phone is stored as empty');
end $$;


-- ===== test: rbac_r1_roles.test.sql
-- RBAC R1 固定角色測試（docs/requirements/MULTI_TENANT_RBAC.md §4）。先載入 _helpers.sql 再執行本檔。

-- Every role holds exactly the permissions of docs/requirements/MULTI_TENANT_RBAC.md §4.3; removed keys are granted to nobody
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_admin uuid := pg_temp.add_member(v_org, 'admin');
  v_editor uuid := pg_temp.add_member(v_org, 'editor');
  v_viewer uuid := pg_temp.add_member(v_org, 'viewer');
  v_view text[] := array[
    'canViewProducts', 'canViewCustomers', 'canViewFactories', 'canViewShelves',
    'canViewOrders', 'canViewPurchases', 'canViewInventory', 'canViewShipping'];
  v_write text[] := array[
    'canCreateProducts', 'canEditProducts', 'canCreateCustomers', 'canEditCustomers',
    'canCreateFactories', 'canEditFactories', 'canCreateShelves', 'canEditShelves',
    'canCreateOrders', 'canEditOrders', 'canCreatePurchases', 'canEditPurchases',
    'canCreateInventory', 'canEditInventory', 'canCreateShipping', 'canEditShipping'];
  v_member_view text[] := array['canViewUsers', 'canViewPermissions', 'canViewSystemSettings'];
  v_admin_only text[] := array['canCreateUsers', 'canEditUsers', 'canEditSystemSettings'];
  v_removed text[] := array[
    'canDeleteProducts', 'canEditPermissions', 'canManageOrganization', 'canManageUsers',
    'canManageRoles', 'canViewAll', 'canEditAll', 'canDeleteAll'];
  v_all text[];
  v_key text;
  v_user uuid;
  v_label text;
  v_expected text[];
begin
  v_all := v_view || v_write || v_member_view || v_admin_only || v_removed;

  perform pg_temp.check(
    (select array_agg(distinct permission_key order by permission_key) from public.role_permissions)
      = (select array_agg(k order by k) from unnest(v_view || v_write || v_member_view || v_admin_only) k),
    'the catalog holds exactly the 30 permission keys');

  for v_user, v_label, v_expected in
    select * from (values
      (v_owner, 'owner', v_view || v_write || v_member_view || v_admin_only),
      (v_admin, 'admin', v_view || v_write || v_member_view || v_admin_only),
      (v_editor, 'editor', v_view || v_write || v_member_view),
      (v_viewer, 'viewer', v_view)
    ) as t(u, l, e)
  loop
    foreach v_key in array v_all loop
      perform pg_temp.check(
        public.user_has_organization_permission(v_user, v_org, v_key) = (v_key = any(v_expected)),
        format('%s %s %s', v_label, case when v_key = any(v_expected) then 'has' else 'lacks' end, v_key));
    end loop;
  end loop;
end $$;

-- Pending, disabled and other organizations' members have no permissions
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  other jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_pending uuid := gen_random_uuid();
  v_disabled uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'admin');
begin
  insert into auth.users (id, aud, role, email)
  values (v_pending, 'authenticated', 'authenticated', 'sql-test-' || v_pending || '@example.test');
  insert into public.user_organizations (user_id, organization_id, is_active, accepted_at, role)
  values (v_pending, v_org, false, null, 'admin');
  update public.user_organizations set is_active = false where user_id = v_disabled and organization_id = v_org;

  perform pg_temp.check(not public.user_has_organization_permission(v_pending, v_org, 'canViewOrders'), 'a pending invitee has no permissions');
  perform pg_temp.check(not public.user_has_organization_permission(v_disabled, v_org, 'canViewOrders'), 'a disabled member has no permissions');
  perform pg_temp.check(not public.user_has_organization_permission((other->>'user_id')::uuid, v_org, 'canViewOrders'),
    'another organization''s owner has no permissions here');
end $$;

-- set_member_role: admins change other members' roles; nobody changes their own role or the owner's
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  other jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_admin uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'admin');
  v_member uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'viewer');
  v_editor uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'editor');
begin
  perform pg_temp.act_as(v_admin);
  perform public.set_member_role(v_org, v_member, 'editor');
  execute 'reset role';
  perform pg_temp.check((select role from public.user_organizations where user_id = v_member and organization_id = v_org) = 'editor',
    'an admin can make a viewer an editor');
  perform pg_temp.check(public.user_has_organization_permission(v_member, v_org, 'canCreateOrders'), 'the new editor can create orders');

  perform pg_temp.act_as(v_admin);
  perform public.set_member_role(v_org, v_member, 'admin');
  execute 'reset role';
  perform pg_temp.check(public.user_has_organization_permission(v_member, v_org, 'canEditUsers'), 'an admin can promote a member to admin');

  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_role(%L, %L, %L)', v_org, v_admin, 'viewer'),
    '不能修改自己的角色', 'nobody can change their own role');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_role(%L, %L, %L)', v_org, v_owner, 'viewer'),
    '不能修改擁有者的角色', 'an admin cannot change the owner''s role');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_role(%L, %L, %L)', v_org, v_member, 'owner'),
    '擁有者只能經由轉移擁有權產生', 'nobody can be made owner through a role change');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_role(%L, %L, %L)', v_org, v_member, 'sales'),
    '角色不存在', 'only the three roles can be assigned');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_role(%L, %L, %L)', v_org, (other->>'user_id')::uuid, 'viewer'),
    '此使用者不是組織成員', 'a non-member cannot be given a role');
  perform pg_temp.check_raises_as(v_editor, format('select public.set_member_role(%L, %L, %L)', v_org, v_member, 'viewer'),
    '權限不足', 'an editor cannot change roles');
  perform pg_temp.check_raises_as((other->>'user_id')::uuid, format('select public.set_member_role(%L, %L, %L)', v_org, v_member, 'viewer'),
    '權限不足', 'an outsider cannot change roles');
end $$;

-- set_member_active: admins disable and re-enable members who joined; not themselves, the owner or invitees
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_admin uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'admin');
  v_editor uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'editor');
  v_pending uuid := gen_random_uuid();
begin
  insert into auth.users (id, aud, role, email)
  values (v_pending, 'authenticated', 'authenticated', 'sql-test-' || v_pending || '@example.test');
  insert into public.user_organizations (user_id, organization_id, is_active, accepted_at, role)
  values (v_pending, v_org, false, null, 'viewer');

  perform pg_temp.act_as(v_admin);
  perform public.set_member_active(v_org, v_editor, false);
  execute 'reset role';
  perform pg_temp.check(not public.user_has_organization_permission(v_editor, v_org, 'canViewOrders'), 'a disabled editor loses access');

  perform pg_temp.act_as(v_admin);
  perform public.set_member_active(v_org, v_editor, true);
  execute 'reset role';
  perform pg_temp.check(public.user_has_organization_permission(v_editor, v_org, 'canCreateOrders'), 're-enabling restores access');

  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_active(%L, %L, false)', v_org, v_admin),
    '不能停用或啟用自己', 'nobody can disable themselves');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_active(%L, %L, false)', v_org, v_owner),
    '不能停用擁有者', 'the owner cannot be disabled');
  perform pg_temp.check_raises_as(v_admin, format('select public.set_member_active(%L, %L, true)', v_org, v_pending),
    '此成員尚未接受邀請', 'an invitation cannot be activated without being accepted');
  perform pg_temp.check_raises_as(v_editor, format('select public.set_member_active(%L, %L, false)', v_org, v_admin),
    '權限不足', 'an editor cannot disable members');
end $$;

-- Clients cannot change who a member is, their role or status directly; resending an invitation still works
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_admin uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'admin');
  v_editor uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'editor');
  v_newcomer uuid := gen_random_uuid();
  v_changed int;
begin
  insert into auth.users (id, aud, role, email)
  values (v_newcomer, 'authenticated', 'authenticated', 'sql-test-' || v_newcomer || '@example.test');

  perform pg_temp.check_raises_as(v_admin,
    format('update public.user_organizations set role = %L where user_id = %L and organization_id = %L', 'viewer', v_editor, v_org),
    '成員的角色與狀態只能經由系統功能修改', 'an admin cannot change a role by updating the row');
  perform pg_temp.check_raises_as(v_owner,
    format('update public.user_organizations set is_active = false where user_id = %L and organization_id = %L', v_editor, v_org),
    '成員的角色與狀態只能經由系統功能修改', 'the owner cannot change a status by updating the row');
  perform pg_temp.check_raises_as(v_owner,
    format('insert into public.user_organizations (user_id, organization_id, role) values (%L, %L, %L)', v_newcomer, v_org, 'admin'),
    '成員只能經由邀請加入組織', 'the owner cannot add a member by inserting a row');

  -- An editor has no update rights on memberships at all: its own row stays as it was
  perform pg_temp.act_as(v_editor);
  update public.user_organizations set invited_at = now() where user_id = v_editor and organization_id = v_org;
  get diagnostics v_changed = row_count;
  execute 'reset role';
  perform pg_temp.check(v_changed = 0, 'an editor cannot update memberships, updated ' || v_changed);

  perform pg_temp.act_as(v_admin);
  update public.user_organizations set invited_at = now() where user_id = v_editor and organization_id = v_org;
  get diagnostics v_changed = row_count;
  execute 'reset role';
  perform pg_temp.check(v_changed = 1, 'an admin can still refresh invited_at when resending an invitation');
end $$;

-- Inviting an existing account: the invitee gets the invited role only after accepting
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_admin uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'admin');
  v_editor uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'editor');
  v_invitee uuid := gen_random_uuid();
  v_email text;
  v_returned uuid;
  v_invitation_role text;
begin
  insert into auth.users (id, aud, role, email)
  values (v_invitee, 'authenticated', 'authenticated', 'sql-test-' || v_invitee || '@example.test')
  returning email into v_email;

  perform pg_temp.act_as(v_admin);
  v_returned := public.add_existing_user_to_organization(v_email, v_org, 'editor');
  execute 'reset role';
  perform pg_temp.check(v_returned = v_invitee, 'the invitation returns the existing account');
  perform pg_temp.check(not public.user_has_organization_permission(v_invitee, v_org, 'canViewOrders'), 'an invitee has no access before accepting');

  perform pg_temp.act_as(v_invitee);
  select role_display_name into v_invitation_role from public.get_my_pending_invitations() where organization_id = v_org;
  perform public.accept_organization_invitation(v_org);
  execute 'reset role';
  perform pg_temp.check(v_invitation_role = '編輯者', 'the invitation shows the invited role, got ' || coalesce(v_invitation_role, 'none'));
  perform pg_temp.check(public.user_has_organization_permission(v_invitee, v_org, 'canCreateOrders'), 'the accepted invitee is an editor');
  perform pg_temp.check(not public.user_has_organization_permission(v_invitee, v_org, 'canEditUsers'), 'the accepted invitee is not an admin');

  perform pg_temp.check_raises_as(v_admin, format('select public.add_existing_user_to_organization(%L, %L, %L)', v_email, v_org, 'owner'),
    '指定的角色無效', 'nobody can be invited as owner');
  perform pg_temp.check_raises_as(v_editor, format('select public.add_existing_user_to_organization(%L, %L, %L)', v_email, v_org, 'viewer'),
    '權限不足', 'an editor cannot invite');
  perform pg_temp.check_raises_as(v_editor,
    format('select public.complete_user_invitation(%L, %L, %L)', gen_random_uuid(), v_org, 'viewer'),
    '權限不足', 'an editor cannot complete a sign-up invitation');
end $$;

-- Transferring ownership: the new owner has every permission, the previous owner stays an admin
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_org uuid := (fx->>'org_id')::uuid;
  v_owner uuid := (fx->>'user_id')::uuid;
  v_editor uuid := pg_temp.add_member((fx->>'org_id')::uuid, 'editor');
begin
  perform pg_temp.check_raises_as(v_editor, format('select public.transfer_organization_ownership(%L, %L)', v_org, v_editor),
    '只有組織擁有者可以轉移所有權', 'only the owner can transfer ownership');

  perform pg_temp.act_as(v_owner);
  perform public.transfer_organization_ownership(v_org, v_editor);
  execute 'reset role';

  perform pg_temp.check((select owner_id from public.organizations where id = v_org) = v_editor, 'the editor is the new owner');
  perform pg_temp.check(public.user_has_organization_permission(v_editor, v_org, 'canEditSystemSettings'), 'the new owner has every permission');
  perform pg_temp.check((select role from public.user_organizations where user_id = v_owner and organization_id = v_org) = 'admin',
    'the previous owner is now an admin');
  perform pg_temp.check(public.user_has_organization_permission(v_owner, v_org, 'canEditUsers'), 'the previous owner keeps admin permissions');
  perform pg_temp.check_raises_as(v_owner, format('select public.transfer_organization_ownership(%L, %L)', v_org, v_owner),
    '只有組織擁有者可以轉移所有權', 'the previous owner can no longer transfer ownership');
end $$;

-- Creating an organization makes the creator an admin member; no per-organization role rows are created
do $$
declare
  v_user uuid := gen_random_uuid();
  v_org uuid;
begin
  insert into auth.users (id, aud, role, email)
  values (v_user, 'authenticated', 'authenticated', 'sql-test-' || v_user || '@example.test');

  perform pg_temp.act_as(v_user);
  insert into public.organizations (name, owner_id) values ('新組織', v_user) returning id into v_org;
  execute 'reset role';

  perform pg_temp.check((select role from public.user_organizations where user_id = v_user and organization_id = v_org and is_active) = 'admin',
    'the creator is an active admin member');
  perform pg_temp.check(to_regclass('public.organization_roles') is null, 'the legacy role table is gone');
end $$;

-- Signed-in users can read the role catalog; anonymous callers can neither read it nor call the permission functions
do $$
declare
  fx jsonb := pg_temp.seed_fixture();
  v_rows int;
begin
  perform pg_temp.act_as((fx->>'user_id')::uuid);
  select count(*) into v_rows from public.role_permissions;
  execute 'reset role';
  perform pg_temp.check(v_rows > 0, 'a signed-in user can read the role catalog');

  perform pg_temp.check(not has_table_privilege('anon', 'public.role_permissions', 'SELECT'), 'anon cannot read the role catalog');
  perform pg_temp.check(not has_function_privilege('anon', 'public.user_has_organization_permission(uuid, uuid, text)', 'EXECUTE'),
    'anon cannot call user_has_organization_permission');
  perform pg_temp.check(not has_function_privilege('anon', 'public.is_organization_owner(uuid, uuid)', 'EXECUTE'),
    'anon cannot call is_organization_owner');
  perform pg_temp.check(not has_function_privilege('anon', 'public.set_member_role(uuid, uuid, text)', 'EXECUTE'),
    'anon cannot call set_member_role');
end $$;


do $$ begin raise exception 'ALL TESTS PASSED'; end $$;
