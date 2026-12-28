import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, ImageUp, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DetailField } from '@/components/common/DetailField';
import { FormField } from '@/components/common/FormField';
import { DEFAULT_LOCALE, LOCALE_NAMES, SUPPORTED_LOCALES, toLocale, type Locale } from '@/i18n/locales';
import { MULTI_LANGUAGE_ENABLED } from '@/lib/appEnvironment';
import { apiErrorMessage } from '@/lib/api/client';
import { useOrganizationInfo, useUpdateOrganizationInfo, type LogoEdit } from '@/hooks/useOrganizationInfo';
import { LOGO_ACCEPT, LOGO_HINT, validateLogoFile } from '@/lib/organizationLogo';
import { OrganizationLogo } from './OrganizationLogo';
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
  const { t } = useTranslation('settings');
  const { data: info, isLoading, error: loadError } = useOrganizationInfo(organizationId);
  const update = useUpdateOrganizationInfo(organizationId);
  const [form, setForm] = useState<OrganizationInfoForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<OrganizationInfoKey, string>>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [logo, setLogo] = useState<LogoEdit>({ kind: 'keep' });
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editing = form !== null;

  // Local preview of a chosen file; the object URL is released when it changes or the card unmounts
  useEffect(() => {
    if (logo.kind !== 'replace') {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(logo.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);

  const startEdit = () => {
    if (!info) return;
    setForm(toOrganizationInfoForm(info));
    setLocale(toLocale(info.default_locale) ?? DEFAULT_LOCALE);
    setErrors({});
    setSaveError(null);
    setLogo({ kind: 'keep' });
    setLogoError(null);
  };

  const cancelEdit = () => {
    setForm(null);
    setErrors({});
    setSaveError(null);
    setLogo({ kind: 'keep' });
    setLogoError(null);
  };

  const handleLogoFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow choosing the same file again after an error
    event.target.value = '';
    if (!file) return;
    const problem = validateLogoFile(file);
    setLogoError(problem);
    if (!problem) setLogo({ kind: 'replace', file });
  };

  const removeLogo = () => {
    setLogoError(null);
    setLogo(info?.logo_path ? { kind: 'remove' } : { kind: 'keep' });
  };

  // What the logo field shows while editing
  const editLogoPath = logo.kind === 'keep' ? info?.logo_path : null;
  const hasEditLogo = logo.kind === 'replace' || !!editLogoPath;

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
    if (MULTI_LANGUAGE_ENABLED && locale !== info.default_locale) changes.default_locale = locale;
    if (Object.keys(changes).length === 0 && logo.kind === 'keep') {
      cancelEdit();
      return;
    }
    setSaveError(null);
    try {
      await update.mutateAsync({ changes, logo, previousLogoPath: info.logo_path });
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
              <DetailField label="組織標誌" wide>
                {info.logo_path && (
                  <OrganizationLogo logoPath={info.logo_path} name={info.name} className="h-16 w-16 rounded border bg-white p-1" />
                )}
              </DetailField>
              {ORGANIZATION_INFO_FIELDS.map((field) => (
                <DetailField key={field.key} label={field.label} wide={field.wide}>
                  {info[field.key]}
                </DetailField>
              ))}
              {MULTI_LANGUAGE_ENABLED && (
                <DetailField label={t('defaultLocale.label')}>
                  {LOCALE_NAMES[toLocale(info.default_locale) ?? DEFAULT_LOCALE]}
                </DetailField>
              )}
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
              <FormField label="組織標誌" htmlFor="organization-logo" error={logoError ?? undefined} hint={LOGO_HINT} wide>
                <div className="flex items-center gap-3">
                  {hasEditLogo ? (
                    <OrganizationLogo
                      logoPath={editLogoPath}
                      previewUrl={previewUrl}
                      name={info.name}
                      className="h-16 w-16 rounded border bg-white p-1"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded border border-dashed text-gray-400">
                      <Building2 className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    id="organization-logo"
                    type="file"
                    accept={LOGO_ACCEPT}
                    onChange={handleLogoFile}
                    className="sr-only"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="上傳標誌"
                    title="上傳標誌"
                  >
                    <ImageUp className="h-4 w-4" />
                  </Button>
                  {hasEditLogo && (
                    <Button type="button" variant="outline" size="icon" onClick={removeLogo} aria-label="移除標誌" title="移除標誌">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </FormField>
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
              {MULTI_LANGUAGE_ENABLED && (
                <FormField label={t('defaultLocale.label')} htmlFor="organization-default-locale" hint={t('defaultLocale.hint')}>
                  <Select value={locale} onValueChange={(value) => setLocale(toLocale(value) ?? DEFAULT_LOCALE)}>
                    <SelectTrigger id="organization-default-locale">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_LOCALES.map((option) => (
                        <SelectItem key={option} value={option}>
                          {LOCALE_NAMES[option]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )}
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
