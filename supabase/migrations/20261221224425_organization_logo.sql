-- Organization logo (docs/requirements/ORGANIZATION_INFO.md §5): a PNG or JPG of at most 2 MB in the
-- public Storage bucket organization-logos, under <organization id>/; shown in the header instead of
-- the default organization icon.

-- ── Column ──────────────────────────────────────────────────────────────────
alter table public.organizations add column logo_path text;

comment on column public.organizations.logo_path is
  'Logo object in the organization-logos bucket (<organization id>/<file>.png|jpg); null shows the default icon';

-- ── Bucket ──────────────────────────────────────────────────────────────────
-- Public read: a logo is meant to be shown; the size and type limits are enforced by Storage itself.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('organization-logos', 'organization-logos', true, 2097152, array['image/png', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- The organization a logo object belongs to: the first folder of its name, or null when it is not a uuid
create or replace function private.organization_logo_owner(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end;
$$;

revoke all on function private.organization_logo_owner(text) from public, anon;
grant execute on function private.organization_logo_owner(text) to authenticated;

-- Members with canEditSystemSettings write and delete files in their organization's folder;
-- members can list them (the Storage API reads the row back when deleting).
create policy organization_logos_select on storage.objects
  for select to authenticated
  using (bucket_id = 'organization-logos'
         and public.user_belongs_to_organization(auth.uid(), private.organization_logo_owner(name)));

create policy organization_logos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'organization-logos'
              and public.user_has_organization_permission(auth.uid(), private.organization_logo_owner(name), 'canEditSystemSettings'));

create policy organization_logos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'organization-logos'
         and public.user_has_organization_permission(auth.uid(), private.organization_logo_owner(name), 'canEditSystemSettings'))
  with check (bucket_id = 'organization-logos'
              and public.user_has_organization_permission(auth.uid(), private.organization_logo_owner(name), 'canEditSystemSettings'));

create policy organization_logos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'organization-logos'
         and public.user_has_organization_permission(auth.uid(), private.organization_logo_owner(name), 'canEditSystemSettings'));

-- ── API ─────────────────────────────────────────────────────────────────────
-- update_organization_info (20261221223257_organization_info.sql) now also takes logo_path:
-- an uploaded object in this organization's folder, or "" to remove the logo.
create or replace function private.update_organization_info(
  p_organization_id uuid,
  p_changes jsonb,
  p_dry_run boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old public.organizations%rowtype;
  v_name text;
  v_address text;
  v_phone text;
  v_fax text;
  v_tax_id text;
  v_bank_account text;
  v_logo_path text;
  v_fields jsonb;
  v_title text;
begin
  perform public.api_require_permission(p_organization_id, 'canEditSystemSettings');
  perform public.api_check_change_keys(p_changes, array['name', 'address', 'phone', 'fax', 'tax_id', 'bank_account', 'logo_path']);

  select * into v_old from public.organizations
  where id = p_organization_id and is_active
  for update;
  if not found then
    perform public.api_fail('P0002', 'organization_not_found', '找不到此組織');
  end if;

  v_name := public.api_changed(p_changes, 'name', v_old.name);
  v_address := public.api_changed(p_changes, 'address', v_old.address);
  v_phone := public.api_changed(p_changes, 'phone', v_old.phone);
  v_fax := public.api_changed(p_changes, 'fax', v_old.fax);
  v_tax_id := public.api_changed(p_changes, 'tax_id', v_old.tax_id);
  v_bank_account := public.api_changed(p_changes, 'bank_account', v_old.bank_account);
  v_logo_path := public.api_changed(p_changes, 'logo_path', v_old.logo_path);

  if v_name is null then
    perform public.api_fail('22023', 'organization_name_required', '請輸入組織名稱');
  end if;
  if char_length(v_name) > 100 then
    perform public.api_fail('22023', 'organization_name_too_long', '組織名稱不可超過 100 個字');
  end if;
  if v_tax_id is not null and v_tax_id !~ '^[0-9]{8}$' then
    perform public.api_fail('22023', 'invalid_tax_id', '統一編號須為 8 位數字');
  end if;
  if v_logo_path is distinct from v_old.logo_path and v_logo_path is not null and (
       private.organization_logo_owner(v_logo_path) is distinct from p_organization_id
       or v_logo_path !~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]+\.(png|jpg)$'
       or not exists (select 1 from storage.objects where bucket_id = 'organization-logos' and name = v_logo_path)
     ) then
    perform public.api_fail('22023', 'invalid_logo', '找不到上傳的組織標誌，請重新上傳');
  end if;

  v_title := format('修改組織「%s」', v_old.name);
  v_fields := public.api_changed_fields(
    '名稱', v_old.name, v_name, '地址', v_old.address, v_address,
    '電話', v_old.phone, v_phone, '傳真', v_old.fax, v_fax,
    '統一編號', v_old.tax_id, v_tax_id, '銀行帳號', v_old.bank_account, v_bank_account,
    '組織標誌',
    case when v_old.logo_path is null then null else '原圖片' end,
    case when v_logo_path is null then null when v_logo_path is distinct from v_old.logo_path then '新圖片' else '原圖片' end
  );
  if p_dry_run then
    return public.api_result(true, p_organization_id, null, v_title, v_fields);
  end if;

  update public.organizations
  set name = v_name, address = v_address, phone = v_phone, fax = v_fax,
      tax_id = v_tax_id, bank_account = v_bank_account, logo_path = v_logo_path
  where id = p_organization_id;

  return public.api_result(false, p_organization_id, null, v_title, v_fields);
end $$;
