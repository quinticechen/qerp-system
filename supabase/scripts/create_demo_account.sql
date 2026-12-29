-- Creates the Demo Account and its organization (docs/requirements/DEMO_ACCOUNT.md). Run once in the SQL Editor after
-- migration 20261229120000_demo_account.sql. Replace __DEMO_PASSWORD__ first and never commit the real password.
-- Running it again fails on the email and changes nothing.
do $$
declare
  v_demo uuid := gen_random_uuid();
  v_owner uuid := gen_random_uuid();
  v_org uuid;
  v_password text := '__DEMO_PASSWORD__';
begin
  if v_password like '\_\_%' then
    raise exception 'Replace the password placeholder first';
  end if;
  if exists (select 1 from auth.users where email in ('demo@qerp.qwizai.com', 'demo-owner@qerp.qwizai.com')) then
    raise exception 'The demo account already exists';
  end if;

  -- The owner exists only so that no real person's profile is visible to the demo account. Nobody knows its password.
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, reauthentication_token)
  select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
    extensions.crypt(u.password, extensions.gen_salt('bf', 10)), now(), '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', u.full_name), now(), now(), '', '', '', '', '', ''
  from (values
    (v_owner, 'demo-owner@qerp.qwizai.com', encode(extensions.gen_random_bytes(32), 'hex'), 'Demo Owner'),
    (v_demo, 'demo@qerp.qwizai.com', v_password, 'Demo User')
  ) u(id, email, password, full_name);

  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select gen_random_uuid(), u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now()
  from auth.users u where u.id in (v_owner, v_demo);

  insert into public.organizations (name, description, owner_id, default_locale)
  values ('Harbour & Loom Textiles (Demo)', 'Fictional fabric wholesaler with sample data', v_owner, 'en')
  returning id into v_org;

  -- Free plan: 100 Query messages a month for everyone who uses the demo together
  update public.organization_subscriptions
  set status = 'active', plan = 'free', activated_by = 'manual', activated_at = now()
  where organization_id = v_org;

  insert into private.demo_accounts (user_id, organization_id) values (v_demo, v_org);
  insert into public.user_organizations (user_id, organization_id, role, is_active, accepted_at, invited_at)
  values (v_demo, v_org, 'editor', true, now(), now());
end $$;

select private.reset_demo_organization();
