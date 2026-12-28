
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Bell, Shield, Database, Mail, AlertTriangle } from 'lucide-react';
import { useCurrentOrganization } from '@/hooks/useCurrentOrganization';
import { useOrganizationPermissions } from '@/hooks/useOrganizationPermissions';
import { DeleteOrganizationDialog } from '@/components/organization/DeleteOrganizationDialog';
import { RecordAuditHistoryButton } from '@/components/common/RecordAuditHistoryButton';
import { UnfinishedFeature } from '@/components/common/UnfinishedFeature';
import { BillingCard } from '@/components/billing/BillingCard';
import { OrganizationInfoCard } from '@/components/organization/OrganizationInfoCard';

const SystemSettings = () => {
  const { t } = useTranslation(['organization', 'terms', 'common']);
  const { organization, hasOrganization } = useCurrentOrganization();
  const { isOwner, hasPermission } = useOrganizationPermissions();
  const canEdit = hasPermission('canEditSystemSettings');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  if (!hasOrganization) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-800">{t('common:nav.system')}</h2>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-gray-700">{t('terms:selectOrganization')}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{t('common:nav.system')}</h2>
        </div>
        <RecordAuditHistoryButton recordId={organization?.id} />
      </div>

      {/* key: switching organization discards an unsaved edit */}
      {organization && <OrganizationInfoCard key={organization.id} organizationId={organization.id} canEdit={canEdit} />}

      {organization && <BillingCard organizationId={organization.id} canEdit={canEdit} />}

      {/* 沒有編輯權限時只能查看；以下設定都還沒有接上功能（UnfinishedFeature：正式環境不顯示） */}
      <fieldset disabled={!canEdit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 通知設定 */}
        <UnfinishedFeature>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="mr-2" size={20} />
                {t('settings.notifications')}
              </CardTitle>
              <CardDescription>
                {t('settings.notificationsHint')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.lowStock')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.lowStockHint')}
                  </p>
                </div>
                <Switch />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.newOrder')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.newOrderHint')}
                  </p>
                </div>
                <Switch />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.shippingReminder')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.shippingReminderHint')}
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </UnfinishedFeature>

        {/* 使用者權限 */}
        <UnfinishedFeature>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="mr-2" size={20} />
                {t('settings.permissions')}
              </CardTitle>
              <CardDescription>
                {t('settings.permissionsHint')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>{t('settings.defaultRole')}</Label>
                <select className="w-full p-2 border border-input rounded-md">
                  <option value="viewer">{t('terms:role.viewer')}</option>
                  <option value="editor">{t('terms:role.editor')}</option>
                </select>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.autoActivate')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.autoActivateHint')}
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </UnfinishedFeature>

        {/* 庫存設定 */}
        <UnfinishedFeature>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Database className="mr-2" size={20} />
                {t('settings.inventory')}
              </CardTitle>
              <CardDescription>
                {t('settings.inventoryHint')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="global-threshold">{t('settings.globalThreshold')}</Label>
                <Input
                  id="global-threshold"
                  type="number"
                  placeholder="100"
                  className="w-full"
                />
                <p className="text-sm text-muted-foreground">
                  {t('settings.globalThresholdHint')}
                </p>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.autoPurchase')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.autoPurchaseHint')}
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </UnfinishedFeature>

        {/* 郵件設定 */}
        <UnfinishedFeature>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Mail className="mr-2" size={20} />
                {t('settings.email')}
              </CardTitle>
              <CardDescription>
                {t('settings.emailHint')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="smtp-server">{t('settings.smtpServer')}</Label>
                <Input
                  id="smtp-server"
                  placeholder="smtp.gmail.com"
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-port">{t('settings.smtpPort')}</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    placeholder="587"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="from-email">{t('settings.senderEmail')}</Label>
                  <Input
                    id="from-email"
                    type="email"
                    placeholder="system@company.com"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">{t('settings.useTls')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.useTlsHint')}
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </UnfinishedFeature>

      </fieldset>

      {/* 危險區域：僅組織擁有者可見 */}
      {isOwner && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center text-red-600">
              <AlertTriangle className="mr-2" size={20} />
              {t('settings.danger')}
            </CardTitle>
            <CardDescription>
              {t('settings.dangerHint')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4">
              <div className="space-y-0.5">
                <Label className="text-base text-red-700">{t('delete.action')}</Label>
                <p className="text-sm text-red-600/80">
                  {t('delete.hint', { name: organization?.name })}
                </p>
              </div>
              <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                {t('delete.action')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 保存設定按鈕：上面的設定都還沒有儲存功能 */}
      {canEdit && (
        <UnfinishedFeature>
        <div className="flex justify-end space-x-4 rounded-lg p-4 pr-28">
          <Button variant="outline">
            {t('settings.reset')}
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            {t('settings.save')}
          </Button>
        </div>
        </UnfinishedFeature>
      )}

      <DeleteOrganizationDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} />
    </div>
  );
};

export default SystemSettings;
