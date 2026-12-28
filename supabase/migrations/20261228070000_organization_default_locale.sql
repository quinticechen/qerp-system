-- Default Locale (docs/requirements/MULTI_LANGUAGE.md): the language an organization's members see
-- unless they chose one themselves. Existing organizations stay in Traditional Chinese.
-- A new language is added to the check constraint and to update_organization_info.

-- ── Column ──────────────────────────────────────────────────────────────────
alter table public.organizations
  add column default_locale text not null default 'zh-TW'
    constraint organizations_default_locale_check check (default_locale in ('zh-TW', 'en'));

comment on column public.organizations.default_locale is
  'Default Locale: interface language of members without a Preferred Locale (zh-TW or en)';

-- ── API ─────────────────────────────────────────────────────────────────────
-- update_organization_info (20261221224425_organization_logo.sql) now also takes default_locale.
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
  v_default_locale text;
  v_fields jsonb;
  v_title text;
begin
  perform public.api_require_permission(p_organization_id, 'canEditSystemSettings');
  perform public.api_check_change_keys(p_changes, array['name', 'address', 'phone', 'fax', 'tax_id', 'bank_account', 'logo_path', 'default_locale']);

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
  v_default_locale := public.api_changed(p_changes, 'default_locale', v_old.default_locale);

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
  -- The same list as organizations_default_locale_check; an empty value is refused because the column is required
  if v_default_locale is null or v_default_locale not in ('zh-TW', 'en') then
    perform public.api_fail('22023', 'invalid_locale', '不支援的語言');
  end if;

  v_title := format('修改組織「%s」', v_old.name);
  v_fields := public.api_changed_fields(
    '名稱', v_old.name, v_name, '地址', v_old.address, v_address,
    '電話', v_old.phone, v_phone, '傳真', v_old.fax, v_fax,
    '統一編號', v_old.tax_id, v_tax_id, '銀行帳號', v_old.bank_account, v_bank_account,
    '組織標誌',
    case when v_old.logo_path is null then null else '原圖片' end,
    case when v_logo_path is null then null when v_logo_path is distinct from v_old.logo_path then '新圖片' else '原圖片' end,
    '預設語言',
    case v_old.default_locale when 'zh-TW' then '繁體中文' when 'en' then 'English' end,
    case v_default_locale when 'zh-TW' then '繁體中文' when 'en' then 'English' end
  );
  if p_dry_run then
    return public.api_result(true, p_organization_id, null, v_title, v_fields);
  end if;

  update public.organizations
  set name = v_name, address = v_address, phone = v_phone, fax = v_fax,
      tax_id = v_tax_id, bank_account = v_bank_account, logo_path = v_logo_path,
      default_locale = v_default_locale
  where id = p_organization_id;

  return public.api_result(false, p_organization_id, null, v_title, v_fields);
end $$;
