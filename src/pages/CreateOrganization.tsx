
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Building2, Users, Settings, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { safeNextPath } from '@/lib/safeNextPath';
import { useAuth } from '@/hooks/useAuth';
import { PendingInvitationsCard } from '@/components/organization/PendingInvitationsCard';
import { apiErrorMessage } from '@/lib/api/client';

interface CreateOrganizationForm {
  name: string;
  description?: string;
}

const CreateOrganization = () => {
  const { t } = useTranslation(['organization', 'terms', 'common']);
  const { register, handleSubmit, formState: { isSubmitting }, reset } = useForm<CreateOrganizationForm>();
  const { toast } = useToast();
  const { createOrganization } = useOrganizationContext();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'));
  const [isCreating, setIsCreating] = useState(false);

  // 如果還在載入認證狀態，顯示載入畫面
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">{t('common:loading')}</p>
        </div>
      </div>
    );
  }

  // 如果用戶未登入，重定向到登入頁面
  if (!user) {
    console.log('CreateOrganization: No user, redirecting to login');
    navigate('/login', { replace: true });
    return null;
  }

  const onSubmit = async (data: CreateOrganizationForm) => {
    // 防止重複提交
    if (isCreating || isSubmitting) {
      console.log('Already creating organization, skipping...');
      return;
    }

    try {
      setIsCreating(true);
      console.log('Submitting organization creation:', data);
      console.log('Current user:', user);
      
      // 驗證表單數據
      if (!data.name || data.name.trim() === '') {
        toast({
          title: t('create.error'),
          description: t('create.missingName'),
          variant: "destructive",
        });
        return;
      }
      
      const result = await createOrganization(data.name.trim(), data.description?.trim());
      console.log('Organization created successfully:', result);
      
      toast({
        title: t('create.createdTitle'),
        description: t('create.createdPreparing'),
      });
      
      // 清除表單
      reset();
      
      // 延遲導航，讓使用者看到成功訊息，然後直接回到首頁讓路由系統處理
      setTimeout(() => {
        navigate(nextPath ?? '/', { replace: true });
      }, 1500);
    } catch (error: any) {
      console.error('Error creating organization:', error);
      
      let errorMessage = t('create.tryLater');
      
      if (error?.code === '42501') {
        errorMessage = t('create.noPermission');
      } else if (error?.message) {
        errorMessage = apiErrorMessage(error);
      } else if (error?.details) {
        errorMessage = error.details;
      } else if (error?.hint) {
        errorMessage = error.hint;
      }
      
      toast({
        title: t('create.error'),
        description: errorMessage,
        variant: "destructive",
      });
      
      // 如果是權限錯誤，建議重新登入
      if (error?.code === '42501') {
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 2000);
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        {/* 歡迎標題 */}
        <div className="text-center">
          <Building2 className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="mt-4 text-3xl font-bold text-gray-900">{t('create.welcome')}</h1>
          <p className="mt-2 text-gray-600">
            {t('create.welcomeHint')}
          </p>
        </div>

        {/* 收到的組織邀請（沒有邀請時不顯示） */}
        <PendingInvitationsCard />

        {/* 功能介紹 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="text-center">
            <CardContent className="pt-6">
              <Users className="mx-auto h-8 w-8 text-blue-600 mb-2" />
              <h3 className="font-semibold">{t('create.teamwork')}</h3>
              <p className="text-sm text-gray-600">{t('create.teamworkHint')}</p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Settings className="mx-auto h-8 w-8 text-green-600 mb-2" />
              <h3 className="font-semibold">{t('create.flexible')}</h3>
              <p className="text-sm text-gray-600">{t('create.flexibleHint')}</p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Shield className="mx-auto h-8 w-8 text-purple-600 mb-2" />
              <h3 className="font-semibold">{t('create.isolated')}</h3>
              <p className="text-sm text-gray-600">{t('create.isolatedHint')}</p>
            </CardContent>
          </Card>
        </div>

        {/* 創建組織表單 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('create.cardTitle')}</CardTitle>
            <CardDescription>
              {t('create.cardHint')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('create.nameRequired')}</Label>
                <Input
                  id="name"
                  {...register('name', { 
                    required: t('create.nameIsRequired'),
                    minLength: { value: 1, message: t('create.missingName') }
                  })}
                  placeholder={t('create.nameExample')}
                  className="text-lg"
                  disabled={isSubmitting || isCreating}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t('create.descriptionLabel')}</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder={t('create.descriptionPlaceholderLong')}
                  rows={3}
                  disabled={isSubmitting || isCreating}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-3"
                disabled={isSubmitting || isCreating}
              >
                {isSubmitting || isCreating ? t('create.pending') : t('create.submitAndStart')}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 說明文字 */}
        <div className="text-center text-sm text-gray-500">
          <p>{t('create.afterwards')}</p>
        </div>
      </div>
    </div>
  );
};

export default CreateOrganization;
