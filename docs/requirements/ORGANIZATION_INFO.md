# Organization Information

> Requirement document. Status: in progress (2026-12-21; migration awaiting the user). Owner: user request (neither parallel session; see [SESSION_COORDINATION.md](../SESSION_COORDINATION.md) §6).

## 1. Goal

組織設定 (`/system`, organization settings) had a 組織資訊 (organization information) card that was only a placeholder, hidden in production by `UnfinishedFeature`. Members could not record their own company's details. This makes the card work and stores the details in the database.

## 2. Fields (user, 2026-12-21)

| Field | Column | Rule |
|-------|--------|------|
| 組織名稱 (name) | `organizations.name` (existing) | Required, at most 100 characters |
| 地址 (address) | `organizations.address` | Optional |
| 電話 (phone) | `organizations.phone` | Optional |
| 傳真 (fax) | `organizations.fax` | Optional |
| 統一編號 (Taiwan business ID) | `organizations.tax_id` | Optional; when filled in, exactly 8 digits |
| 銀行帳號 (bank account) | `organizations.bank_account` | Optional free text (bank, branch and number in one line) |

All values are trimmed; an empty value is stored as `null`.

## 3. Decisions

| Question | Decision |
|----------|----------|
| Who may edit | Members with `canEditSystemSettings` (owner and admin), the key the page already used. Editors and viewers see the card read-only. The existing RLS policy lets only the owner update `organizations` directly, so edits go through an API instead of widening RLS. |
| How it is saved | Business API `update_organization_info(p_organization_id, p_changes, p_dry_run)`, same contract as the other update APIs ([API.md](../API.md) §2): only the keys in `p_changes` change, `""` clears a field, `p_dry_run` returns the summary without writing, errors through `api_fail()`. `SECURITY DEFINER` implementation in `private`, `SECURITY INVOKER` wrapper in `public`. |
| 統一編號 check | Format only (8 digits); no checksum, so a foreign company can leave it empty. |
| Layout | View first, then 編輯 (icon button) → form with 取消 / 更新, the same modes as `RecordDialog` but inline in the card. |
| History | The existing audit trigger on `organizations` records the changes; the page's 編輯紀錄 button shows them, with field labels 統一編號 and 銀行帳號 added. |
| AI query tool | Not in this change. |

## 4. Implementation

- Migration `supabase/migrations/20261221223257_organization_info.sql`; test `supabase/tests/organization_info.test.sql` (owner and admin can edit, editor and outsiders get `forbidden`, name required, 8-digit tax ID, unknown keys refused, dry run writes nothing, anon cannot execute).
- Frontend: `src/components/organization/OrganizationInfoCard.tsx` (test alongside), `src/hooks/useOrganizationInfo.ts`, `src/lib/organizationInfoForm.ts`, `src/lib/api/organization.ts`. Renaming refreshes the organization switcher without the full-page loading screen (`refreshOrganizations({ silent: true })`).
