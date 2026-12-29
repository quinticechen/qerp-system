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
