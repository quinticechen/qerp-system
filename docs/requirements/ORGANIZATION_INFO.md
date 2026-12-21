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

## 4. Implementation (fields)

- Migration `supabase/migrations/20261221223257_organization_info.sql`; test `supabase/tests/organization_info.test.sql` (owner and admin can edit, editor and outsiders get `forbidden`, name required, 8-digit tax ID, unknown keys refused, dry run writes nothing, anon cannot execute).
- Frontend: `src/components/organization/OrganizationInfoCard.tsx` (test alongside), `src/hooks/useOrganizationInfo.ts`, `src/lib/organizationInfoForm.ts`, `src/lib/api/organization.ts`. Renaming refreshes the organization switcher without the full-page loading screen (`refreshOrganizations({ silent: true })`).

## 5. Logo (user, 2026-12-21)

Members upload the organization's logo; it replaces the default building icon next to the organization name in the header (organization switcher, also in its list).

| Question | Decision |
|----------|----------|
| Files | PNG or JPG, at most 2 MB (the user asked for a size limit; 2 MB chosen). Enforced by the Storage bucket itself (`file_size_limit`, `allowed_mime_types`) and checked in the browser first for a clear message. |
| Where | Supabase Storage bucket `organization-logos`, **public read** (a logo is meant to be shown, so no signed URLs), files under `<organization id>/logo-<timestamp>.png` (or `.jpg`). A new name for every upload, so no browser shows a cached old logo. |
| Who | Storage policies: members with `canEditSystemSettings` upload and delete in their organization's folder (`private.organization_logo_owner()` reads the folder); members can list. |
| Saving | In the 組織資訊 card's edit mode (upload icon / remove icon), saved with 更新: the file is uploaded, then `update_organization_info` saves `logo_path` after checking the file exists in the organization's folder. If saving fails the upload is deleted; after a replace or remove the old file is deleted (best effort). |
| History | The API summary shows 組織標誌 (logo) as 新圖片 / 原圖片 (new / previous image) rather than file paths; the audit trail (編輯紀錄) records the old and new path under the label 組織標誌. |

Implementation: migration `supabase/migrations/20261221224425_organization_logo.sql` (column, bucket, policies, `update_organization_info` with `logo_path`), test `supabase/tests/organization_logo.test.sql`; `src/lib/organizationLogo.ts`, `src/components/organization/OrganizationLogo.tsx`, `OrganizationSwitcher.tsx`, the card and hook above (tests `OrganizationInfoCard.test.tsx`, `useOrganizationInfo.test.tsx`).
