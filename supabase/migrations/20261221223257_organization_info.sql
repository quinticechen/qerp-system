-- Organization information (docs/requirements/ORGANIZATION_INFO.md): the organization's own contact,
-- tax and bank details, edited on 組織設定 (/system) by members with canEditSystemSettings.

-- ── Columns ─────────────────────────────────────────────────────────────────
alter table public.organizations
  add column address text,
  add column phone text,
  add column fax text,
  add column tax_id text,
  add column bank_account text;

comment on column public.organizations.address is 'Organization address (組織地址)';
comment on column public.organizations.phone is 'Organization phone (電話)';
comment on column public.organizations.fax is 'Organization fax (傳真)';
comment on column public.organizations.tax_id is 'Taiwan business ID (統一編號), 8 digits';
comment on column public.organizations.bank_account is 'Bank account for payments (銀行帳號), free text: bank, branch and number';

-- ── API ─────────────────────────────────────────────────────────────────────
-- Same shape as the other update APIs (docs/API.md §2): only the keys in p_changes change,
-- an empty string clears a field, p_dry_run validates and returns the summary without writing.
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
  v_fields jsonb;
  v_title text;
begin
  perform public.api_require_permission(p_organization_id, 'canEditSystemSettings');
  perform public.api_check_change_keys(p_changes, array['name', 'address', 'phone', 'fax', 'tax_id', 'bank_account']);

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

  if v_name is null then
    perform public.api_fail('22023', 'organization_name_required', '請輸入組織名稱');
  end if;
  if char_length(v_name) > 100 then
    perform public.api_fail('22023', 'organization_name_too_long', '組織名稱不可超過 100 個字');
  end if;
  if v_tax_id is not null and v_tax_id !~ '^[0-9]{8}$' then
    perform public.api_fail('22023', 'invalid_tax_id', '統一編號須為 8 位數字');
  end if;

  v_title := format('修改組織「%s」', v_old.name);
  v_fields := public.api_changed_fields(
    '名稱', v_old.name, v_name, '地址', v_old.address, v_address,
    '電話', v_old.phone, v_phone, '傳真', v_old.fax, v_fax,
    '統一編號', v_old.tax_id, v_tax_id, '銀行帳號', v_old.bank_account, v_bank_account
  );
  if p_dry_run then
    return public.api_result(true, p_organization_id, null, v_title, v_fields);
  end if;

  update public.organizations
  set name = v_name, address = v_address, phone = v_phone, fax = v_fax,
      tax_id = v_tax_id, bank_account = v_bank_account
  where id = p_organization_id;

  return public.api_result(false, p_organization_id, null, v_title, v_fields);
end $$;

revoke all on function private.update_organization_info(uuid, jsonb, boolean) from public, anon;
grant execute on function private.update_organization_info(uuid, jsonb, boolean) to authenticated;

create or replace function public.update_organization_info(
  p_organization_id uuid,
  p_changes jsonb,
  p_dry_run boolean default false
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.update_organization_info(p_organization_id, p_changes, p_dry_run) $$;

revoke all on function public.update_organization_info(uuid, jsonb, boolean) from public, anon;
grant execute on function public.update_organization_info(uuid, jsonb, boolean) to authenticated;
