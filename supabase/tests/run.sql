-- 自動產生（build-run.sh），請勿手動修改。
-- 結果為 "ALL TESTS PASSED" 代表通過；"FAIL: ..." 或其他錯誤代表未通過。
-- 最後一定會丟出例外，整批 SQL 會回滾，不會留下任何變更。

-- ===== migration: 20261229120000_demo_account.sql
-- Demo Account: one shared sign-in that companies use to try QERP (docs/requirements/DEMO_ACCOUNT.md).
-- Its password is public, so everything a visitor could do to lock others out, leave the demo organization or
-- spend without limit is refused here, in the database.

-- ── Which accounts are demo accounts ────────────────────────────────────────
create table private.demo_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade
);
comment on table private.demo_accounts is
  'Shared demo sign-ins and the only organization each may belong to. Written by hand in the SQL Editor.';
alter table private.demo_accounts enable row level security;
revoke all on private.demo_accounts from public, anon, authenticated;

-- ── Sign-in details can't be changed ────────────────────────────────────────
-- Applies to the app and the Auth server; the SQL Editor (session user postgres) can still change them.
create or replace function private.protect_demo_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if session_user not in ('authenticator', 'supabase_auth_admin')
     or not exists (select 1 from private.demo_accounts d where d.user_id = old.id) then
    return new;
  end if;

  if new.encrypted_password is distinct from old.encrypted_password
     or new.email is distinct from old.email
     or coalesce(new.email_change, '') <> coalesce(old.email_change, '')
     or new.phone is distinct from old.phone
     or coalesce(new.phone_change, '') <> coalesce(old.phone_change, '') then
    raise exception 'The demo account sign-in details cannot be changed' using errcode = '42501';
  end if;

  -- Interface language and other metadata: a visitor's choice must not follow the next visitor
  new.raw_user_meta_data := old.raw_user_meta_data;
  return new;
end $$;
revoke all on function private.protect_demo_sign_in() from public, anon, authenticated;

-- The condition keeps ordinary sign-ins (last_sign_in_at) away from the function
create trigger protect_demo_sign_in
  before update on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password
     or old.email is distinct from new.email
     or old.email_change is distinct from new.email_change
     or old.phone is distinct from new.phone
     or old.phone_change is distinct from new.phone_change
     or old.raw_user_meta_data is distinct from new.raw_user_meta_data)
  execute function private.protect_demo_sign_in();

create or replace function private.refuse_demo_mfa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from private.demo_accounts d where d.user_id = new.user_id) then
    raise exception 'The demo account cannot add a second factor' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.refuse_demo_mfa() from public, anon, authenticated;

create trigger refuse_demo_mfa
  before insert on auth.mfa_factors
  for each row execute function private.refuse_demo_mfa();

create or replace function private.protect_demo_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if session_user in ('authenticator', 'supabase_auth_admin')
     and exists (select 1 from private.demo_accounts d where d.user_id = old.id) then
    perform public.api_fail('55000', 'demo_account', '展示帳號的個人資料不能修改');
  end if;
  return new;
end $$;
revoke all on function private.protect_demo_profile() from public, anon, authenticated;

create trigger protect_demo_profile
  before update on public.profiles
  for each row execute function private.protect_demo_profile();

-- ── Only ever a member of the demo organization ─────────────────────────────
-- Creating an organization adds its owner as a member, so this also refuses creating one, and with it every
-- owner-only action (inviting people, billing, deleting).
create or replace function private.keep_demo_account_in_its_organization()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from private.demo_accounts d
             where d.user_id = new.user_id and d.organization_id <> new.organization_id) then
    perform public.api_fail('55000', 'demo_account', '展示帳號只能使用展示組織');
  end if;
  return new;
end $$;
revoke all on function private.keep_demo_account_in_its_organization() from public, anon, authenticated;

create trigger keep_demo_account_in_its_organization
  before insert or update on public.user_organizations
  for each row execute function private.keep_demo_account_in_its_organization();

-- ── Query allowance counts answers, not only saved questions ────────────────
-- query_messages are written and deleted by the client, so deleting a chat (or calling /query without saving the
-- question) gave the allowance back. The server writes one query_traces row per request and users can't delete
-- recent ones. Otherwise the same as 20261116171234_billing_subscriptions.sql.
create or replace function private.get_organization_entitlement(_organization_id uuid)
returns jsonb
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  v_sub public.organization_subscriptions;
  v_limits record;
  v_members integer;
  v_used integer;
  v_month_start timestamptz := date_trunc('month', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei';
begin
  if not (private.user_belongs_to_organization(auth.uid(), _organization_id)
          or private.is_organization_owner(auth.uid(), _organization_id)) then
    perform public.api_fail('42501', 'not_member', '你不是這個組織的成員');
  end if;

  select * into v_sub from public.organization_subscriptions where organization_id = _organization_id;
  select * into v_limits from private.plan_limits(coalesce(v_sub.plan, 'free'), coalesce(v_sub.status, 'pending'));

  select count(*) into v_members from public.user_organizations
  where organization_id = _organization_id and is_active;

  select greatest(
    (select count(*) from public.query_messages m join public.query_sessions s on s.id = m.session_id
     where s.organization_id = _organization_id and m.role = 'user' and m.created_at >= v_month_start),
    (select count(*) from public.query_traces t
     where t.organization_id = _organization_id and t.created_at >= v_month_start)
  ) into v_used;

  return jsonb_build_object(
    'plan', coalesce(v_sub.plan, 'free'),
    'status', coalesce(v_sub.status, 'pending'),
    'billing_period', v_sub.billing_period,
    'current_period_end', v_sub.current_period_end,
    'cancel_at_period_end', coalesce(v_sub.cancel_at_period_end, false),
    'max_members', v_limits.max_members,
    'members', v_members,
    'query_messages_per_month', v_limits.query_messages_per_month,
    'query_messages_used', v_used
  );
end $function$;

-- ── Sample data ─────────────────────────────────────────────────────────────
-- Empties the demo organization and fills it with English sample data dated around today. Everything is fictional:
-- example.com addresses and phone numbers from the ranges Ofcom reserves for drama.
-- Run it before sending the demo to a company:  select private.reset_demo_organization();
create or replace function private.reset_demo_organization()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_org uuid;
  v_today date := (now() at time zone 'Asia/Taipei')::date;
  v_claims text := current_setting('request.jwt.claims', true);
  v_ids jsonb := '{}';   -- sample key → id (customers, factories, shelves, colors, orders, purchase orders, rolls)
  v_result jsonb;
  v_items jsonb;
  v_day date;
  r jsonb;
  i jsonb;
begin
  select user_id, organization_id into strict v_user, v_org from private.demo_accounts;

  delete from query_sessions where organization_id = v_org;
  delete from query_pending_actions where organization_id = v_org;
  delete from shippings where organization_id = v_org;
  delete from inventory_rolls where inventory_id in (select id from inventories where organization_id = v_org);
  delete from inventories where organization_id = v_org;
  delete from purchase_orders where organization_id = v_org;
  delete from orders where organization_id = v_org;
  delete from products_new where organization_id = v_org;
  delete from product_groups where organization_id = v_org;
  delete from warehouses where organization_id = v_org;
  delete from customers where organization_id = v_org;
  delete from factories where organization_id = v_org;

  -- The business APIs check permissions and record who did it: run them as the demo account
  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);

  for r in select * from jsonb_array_elements('[
    {"k":"c1","name":"Northgate Apparel","contact":"Emma Clarke","phone":"07700 900101","land":"020 7946 0101","email":"emma@northgate.example.com","address":"12 Mill Lane, Manchester","note":"Prefers deliveries before noon"},
    {"k":"c2","name":"Willow & Finch Clothing","contact":"James Okafor","phone":"07700 900102","email":"james@willowfinch.example.com","address":"48 Bridge Street, Leeds"},
    {"k":"c3","name":"Peak Trail Outdoor","contact":"Sofia Rossi","phone":"07700 900103","land":"0114 496 0103","email":"sofia@peaktrail.example.com","address":"7 Summit Way, Sheffield","note":"Needs a test report with every recycled fabric"},
    {"k":"c4","name":"Little Acorn Kidswear","contact":"Hannah Lee","phone":"07700 900104","email":"hannah@littleacorn.example.com","address":"3 Orchard Close, Bristol"},
    {"k":"c5","name":"Studio Marlowe","contact":"Oliver Grant","phone":"07700 900105","land":"020 7946 0105","email":"oliver@marlowe.example.com","address":"91 Canal Road, London"}
  ]') loop
    v_result := create_customer(v_org, r->>'name', r->>'contact', r->>'phone', r->>'land', null, r->>'email', r->>'address', r->>'note');
    v_ids := v_ids || jsonb_build_object(r->>'k', v_result->>'id');
  end loop;

  for r in select * from jsonb_array_elements('[
    {"k":"f1","name":"Riverside Knitting Mill","contact":"Daniel Wu","phone":"07700 900201","email":"daniel@riverside.example.com","address":"Unit 4, Riverside Industrial Park","note":"Knits; usual lead time 14 days"},
    {"k":"f2","name":"Highland Weaving Co.","contact":"Fiona Murray","phone":"07700 900202","email":"fiona@highland.example.com","address":"22 Loom Street","note":"Woven fabrics; usual lead time 21 days"},
    {"k":"f3","name":"EcoSpin Textiles","contact":"Ravi Patel","phone":"07700 900203","email":"ravi@ecospin.example.com","address":"9 Greenfield Road","note":"Recycled yarns and fabrics"}
  ]') loop
    v_result := create_factory(v_org, r->>'name', r->>'contact', r->>'phone', null, null, r->>'email', r->>'address', r->>'note');
    v_ids := v_ids || jsonb_build_object(r->>'k', v_result->>'id');
  end loop;

  for r in select * from jsonb_array_elements('[
    {"k":"w1","name":"Main Warehouse A","location":"Ground floor, aisles 1-6"},
    {"k":"w2","name":"Main Warehouse B","location":"First floor, aisles 7-12"},
    {"k":"w3","name":"Sample Room","location":"Next to the office"}
  ]') loop
    v_result := create_shelf(v_org, r->>'name', r->>'location');
    v_ids := v_ids || jsonb_build_object(r->>'k', v_result->>'id');
  end loop;

  -- Categories are stored values (Chinese), shown in the interface language
  for r in select * from jsonb_array_elements('[
    {"name":"Organic Cotton Jersey","category":"布料","colors":[
      {"k":"p1","color":"Off White","color_code":"OC-01","color_hex":"#F5F1E6","stock_threshold":200},
      {"k":"p2","color":"Navy","color_code":"OC-02","color_hex":"#1F2A44","stock_threshold":80},
      {"k":"p3","color":"Sage Green","color_code":"OC-03","color_hex":"#9CAF88","stock_threshold":100}]},
    {"name":"Linen Blend","category":"布料","colors":[
      {"k":"p4","color":"Natural","color_code":"LB-01","color_hex":"#D8C9A8","stock_threshold":100},
      {"k":"p5","color":"Terracotta","color_code":"LB-02","color_hex":"#C66B3D","stock_threshold":80}]},
    {"name":"Recycled Polyester Fleece","category":"布料","colors":[
      {"k":"p6","color":"Charcoal","color_code":"RF-01","color_hex":"#3C4043","stock_threshold":40},
      {"k":"p7","color":"Forest Green","color_code":"RF-02","color_hex":"#2E5339","stock_threshold":150}]},
    {"name":"Cotton Twill","category":"布料","colors":[
      {"k":"p8","color":"Khaki","color_code":"CT-01","color_hex":"#B5A27A","stock_threshold":40},
      {"k":"p9","color":"Black","color_code":"CT-02","color_hex":"#1B1B1B","stock_threshold":120}]},
    {"name":"Recycled Cotton Yarn 30s","category":"紗線","colors":[
      {"k":"p10","color":"Undyed","color_code":"YN-01","color_hex":"#EDE6D6"}]}
  ]') loop
    v_result := create_product(v_org, r->>'name', (select jsonb_agg(c - 'k') from jsonb_array_elements(r->'colors') c), r->>'category');
    for i in select * from jsonb_array_elements(r->'colors') loop
      v_ids := v_ids || jsonb_build_object(i->>'k', (
        select id from products_new where group_id = (v_result->>'id')::uuid and color_code = i->>'color_code'));
    end loop;
  end loop;

  -- "ago" is days before today. One document of each kind a day at most, so every number ends in 0001.
  for r in select * from jsonb_array_elements('[
    {"k":"o1","c":"c1","f":["f1"],"ago":42,"note":"Spring basics, first drop","items":[["p1",300,260],["p2",200,275]]},
    {"k":"o2","c":"c3","f":["f3"],"ago":36,"note":"Fleece for the winter range","items":[["p6",250,320]]},
    {"k":"o3","c":"c2","f":["f2"],"ago":28,"items":[["p4",180,410],["p5",120,425]]},
    {"k":"o4","c":"c5","f":["f2"],"ago":20,"note":"Trouser programme","items":[["p8",220,295],["p9",160,300]]},
    {"k":"o5","c":"c4","f":["f1"],"ago":13,"note":"Babywear, needs soft finish","items":[["p3",150,280],["p1",120,265]]},
    {"k":"o6","c":"c3","f":["f3"],"ago":8,"items":[["p7",300,325]]},
    {"k":"o7","c":"c1","f":[],"ago":4,"note":"Repeat of the navy jersey","items":[["p2",180,275]]},
    {"k":"o8","c":"c2","f":[],"ago":1,"note":"Waiting for the customer to confirm colours","items":[["p5",90,425],["p10",60,190]]}
  ]') loop
    select jsonb_agg(jsonb_build_object('product_id', v_ids->>(x->>0), 'quantity', x->1, 'unit_price', x->2, 'total_rolls', ceil((x->>1)::numeric / 50)))
      into v_items from jsonb_array_elements(r->'items') x;
    v_result := create_order(v_org, (v_ids->>(r->>'c'))::uuid, v_items,
      array(select (v_ids->>f)::uuid from jsonb_array_elements_text(r->'f') f), r->>'note');
    v_day := v_today - (r->>'ago')::int;
    update orders set order_number = 'B' || to_char(v_day, 'YYYYMMDD') || '0001', created_at = v_day + time '02:30'
      where id = (v_result->>'id')::uuid;
    v_ids := v_ids || jsonb_build_object(r->>'k', v_result->>'id');
  end loop;

  -- "due" is the expected arrival, days from today: s4 is late, s5 and s6 are on the way
  for r in select * from jsonb_array_elements('[
    {"k":"s1","f":"f1","o":["o1"],"ago":40,"due":-25,"items":[["p1",350,150],["p2",300,158]]},
    {"k":"s2","f":"f3","o":["o2"],"ago":34,"due":-18,"items":[["p6",300,190]]},
    {"k":"s3","f":"f2","o":["o3"],"ago":26,"due":-8,"items":[["p4",250,240],["p5",150,248]]},
    {"k":"s4","f":"f2","o":["o4"],"ago":19,"due":-2,"note":"Mill reported a loom breakdown","items":[["p8",250,170],["p9",200,172]]},
    {"k":"s5","f":"f1","o":["o5"],"ago":12,"due":4,"items":[["p3",180,162],["p1",120,150]]},
    {"k":"s6","f":"f3","o":["o6"],"ago":7,"due":11,"items":[["p7",320,192]]}
  ]') loop
    select jsonb_agg(jsonb_build_object('product_id', v_ids->>(x->>0), 'ordered_quantity', x->1, 'unit_price', x->2, 'ordered_rolls', ceil((x->>1)::numeric / 50)))
      into v_items from jsonb_array_elements(r->'items') x;
    v_day := v_today - (r->>'ago')::int;
    v_result := create_purchase_order(v_org, (v_ids->>(r->>'f'))::uuid, v_items,
      array(select (v_ids->>o)::uuid from jsonb_array_elements_text(r->'o') o), v_today + (r->>'due')::int, r->>'note', v_day);
    update purchase_orders set po_number = 'P' || to_char(v_day, 'YYYYMMDD') || '0001', created_at = v_day + time '03:00'
      where id = (v_result->>'id')::uuid;
    v_ids := v_ids || jsonb_build_object(r->>'k', v_result->>'id');
  end loop;

  -- Rolls: [color, number of rolls, kg each, shelf, position, grade]. Roll numbers are unique across organizations: HL-.
  for r in select * from jsonb_array_elements('[
    {"s":"s1","ago":25,"rolls":[["p1",7,50,"w1","A-01","A"],["p2",5,50,"w1","A-02","A"],["p2",1,50,"w1","A-02","B"]]},
    {"s":"s2","ago":17,"note":"Test report filed","rolls":[["p6",6,50,"w2","C-01","A"]]},
    {"s":"s3","ago":7,"rolls":[["p4",5,50,"w1","B-01","A"],["p5",2,50,"w1","B-02","A"],["p5",1,50,"w3","S-01","C"]]},
    {"s":"s4","ago":3,"note":"First part only; the rest is delayed","rolls":[["p8",3,50,"w2","D-01","A"]]}
  ]') loop
    select jsonb_agg(jsonb_build_object('product_id', v_ids->>(x->>0), 'quantity', x->2, 'warehouse_id', v_ids->>(x->>3),
        'shelf', x->4, 'quality', x->5, 'roll_number', upper('HL-' || (r->>'s') || '-' || (x->>0) || (x->>5) || '-' || n)))
      into v_items from jsonb_array_elements(r->'rolls') x, generate_series(1, (x->>1)::int) n;
    v_day := v_today - (r->>'ago')::int;
    v_result := receive_inventory(v_org, (v_ids->>(r->>'s'))::uuid, v_items, v_day, r->>'note');
    update inventories set receipt_number = 'I' || to_char(v_day, 'YYYYMMDD') || '0001', created_at = v_day + time '04:00'
      where id = (v_result->>'id')::uuid;
  end loop;

  -- Shipped rolls: [roll number without its last part, how many rolls, kg from each]
  for r in select * from jsonb_array_elements('[
    {"o":"o1","ago":22,"items":[["HL-S1-P1A",6,50],["HL-S1-P2A",4,50]]},
    {"o":"o2","ago":15,"items":[["HL-S2-P6A",5,50]]},
    {"o":"o3","ago":5,"note":"Terracotta to follow","items":[["HL-S3-P4A",3,50]]},
    {"o":"o4","ago":2,"items":[["HL-S4-P8A",2,50]]}
  ]') loop
    select jsonb_agg(jsonb_build_object('shipped_quantity', x->2, 'inventory_roll_id', (
        select ir.id from inventory_rolls ir join inventories b on b.id = ir.inventory_id
        where b.organization_id = v_org and ir.roll_number = (x->>0) || '-' || n)))
      into v_items from jsonb_array_elements(r->'items') x, generate_series(1, (x->>1)::int) n;
    v_day := v_today - (r->>'ago')::int;
    v_result := create_shipping(v_org, (v_ids->>(r->>'o'))::uuid, v_items, v_day, r->>'note');
    update shippings set shipping_number = 'O' || to_char(v_day, 'YYYYMMDD') || '0001', created_at = v_day + time '06:00'
      where id = (v_result->>'id')::uuid;
  end loop;

  perform update_order(v_org, (v_ids->>'o1')::uuid, '{"status":"completed","payment_status":"paid"}');
  perform update_order(v_org, (v_ids->>'o2')::uuid, '{"status":"completed","payment_status":"partial_paid"}');
  perform update_order(v_org, (v_ids->>'o3')::uuid, '{"payment_status":"partial_paid"}');
  perform update_order(v_org, (v_ids->>'o7')::uuid, '{"status":"confirmed"}');

  -- What earlier visitors did, and the building of the sample data itself
  delete from record_audit_logs where organization_id = v_org;
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);

  return format('%s customers, %s orders, %s purchase orders, %s rolls',
    (select count(*) from customers where organization_id = v_org), (select count(*) from orders where organization_id = v_org),
    (select count(*) from purchase_orders where organization_id = v_org),
    (select count(*) from inventory_rolls ir join inventories b on b.id = ir.inventory_id where b.organization_id = v_org));
end $$;
revoke all on function private.reset_demo_organization() from public, anon, authenticated;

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

-- ===== test: demo_account.test.sql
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
