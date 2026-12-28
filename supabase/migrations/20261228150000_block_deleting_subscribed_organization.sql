-- An organization can't be deleted while Stripe will still charge for it.
--
-- Deleting is a soft delete (organizations.is_active = false) and does not touch Stripe, so the customer would keep
-- being charged for an organization they can no longer open. The interface already refuses; this covers every other
-- way in, including an owner updating the table directly.
-- Requirement: docs/requirements/LEGAL_COMPLIANCE.md

create or replace function private.refuse_deleting_subscribed_organization()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.organization_subscriptions s
    where s.organization_id = old.id
      and s.plan <> 'free'
      and s.stripe_subscription_id is not null
      and not s.cancel_at_period_end
  ) then
    perform public.api_fail('55000', 'subscription_renews', '訂閱仍會自動續訂，請先取消訂閱再刪除組織');
  end if;
  return new;
end $$;

revoke all on function private.refuse_deleting_subscribed_organization() from public, anon, authenticated;

create trigger refuse_deleting_subscribed_organization
  before update of is_active on public.organizations
  for each row
  when (old.is_active and not new.is_active)
  execute function private.refuse_deleting_subscribed_organization();
