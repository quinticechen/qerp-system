import React, { useState } from 'react';
import { Building2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { apiErrorMessage } from '@/lib/api/client';
import { useOrganizationInfo, useUpdateOrganizationInfo } from '@/hooks/useOrganizationInfo';
import {
  ORGANIZATION_INFO_FIELDS,
  organizationInfoChanges,
  toOrganizationInfoForm,
  validateOrganizationInfo,
  type OrganizationInfoForm,
  type OrganizationInfoKey,
} from '@/lib/organizationInfoForm';

interface OrganizationInfoCardProps {
  organizationId: string;
  canEdit: boolean;
}

const FORM_ID = 'organization-info-form';

/** 組織資訊 on 組織設定: view first; 編輯 switches to a form with 取消 and 更新, like RecordDialog. */
export function OrganizationInfoCard({ organizationId, canEdit }: OrganizationInfoCardProps) {
  const { data: info, isLoading, error: loadError } = useOrganizationInfo(organizationId);
  const update = useUpdateOrganizationInfo(organizationId);
  const [form, setForm] = useState<OrganizationInfoForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<OrganizationInfoKey, string>>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const editing = form !== null;

  const startEdit = () => {
    if (!info) return;
    setForm(toOrganizationInfoForm(info));
    setErrors({});
    setSaveError(null);
  };

  const cancelEdit = () => {
    setForm(null);
    setErrors({});
    setSaveError(null);
  };

  const handleChange = (key: OrganizationInfoKey, value: string) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form || !info) return;
    const nextErrors = validateOrganizationInfo(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const changes = organizationInfoChanges(info, form);
    if (Object.keys(changes).length === 0) {
      cancelEdit();
      return;
    }
    setSaveError(null);
    try {
      await update.mutateAsync(changes);
      toast.success('組織資訊已更新');
      cancelEdit();
    } catch (err) {
      setSaveError(apiErrorMessage(err, '更新組織資訊失敗，請稍後再試'));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" aria-hidden="true" />
          組織資訊
        </CardTitle>
        <CardDescription>組織的基本資料，例如地址、統一編號與收款帳號</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-gray-500">載入中...</p>}
        {loadError && (
          <p role="alert" className="text-sm text-red-700">無法載入組織資訊，請重新整理頁面</p>
        )}

        {info && !editing && (
          <>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ORGANIZATION_INFO_FIELDS.map((field) => (
                <DetailField key={field.key} label={field.label} wide={field.wide}>
                  {info[field.key]}
                </DetailField>
              ))}
            </dl>
            {canEdit && (
              <div className="flex justify-end border-t pt-4">
                <Button size="icon" onClick={startEdit} aria-label="編輯" title="編輯">
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}

        {info && editing && form && (
          <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ORGANIZATION_INFO_FIELDS.map((field) => {
                const id = `organization-${field.key}`;
                return (
                  <FormField
                    key={field.key}
                    label={field.label}
                    htmlFor={id}
                    required={field.required}
                    error={errors[field.key]}
                    wide={field.wide}
                  >
                    <Input
                      id={id}
                      type={field.type}
                      inputMode={field.inputMode}
                      maxLength={field.maxLength}
                      value={form[field.key]}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      aria-invalid={!!errors[field.key]}
                      className={errors[field.key] ? 'border-destructive' : undefined}
                    />
                  </FormField>
                );
              })}
            </div>
            {saveError && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {saveError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={cancelEdit} disabled={update.isPending}>
                取消
              </Button>
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? '更新中...' : '更新'}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
