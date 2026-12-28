
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { RecordDialog } from '@/components/common/RecordDialog';
import { FormField } from '@/components/common/FormField';

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CreateOrganizationForm {
  name: string;
  description?: string;
}

export const CreateOrganizationDialog = ({ open, onOpenChange }: CreateOrganizationDialogProps) => {
  const { t } = useTranslation('organization');
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<CreateOrganizationForm>();
  const { toast } = useToast();
  const { createOrganization } = useOrganizationContext();

  const onSubmit = async (data: CreateOrganizationForm) => {
    try {
      await createOrganization(data.name, data.description);
      toast({
        title: t('create.createdTitle'),
        description: t('create.created'),
      });
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating organization:', error);
      toast({
        title: t('create.error'),
        description: t('create.tryLater'),
        variant: "destructive",
      });
    }
  };

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      title={t('create.title')}
      description={t('create.description')}
      formId="create-organization-form"
      submitting={isSubmitting}
      submitLabel={t('create.submit')}
    >
      <form id="create-organization-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label={t('create.name')} htmlFor="organization-name" required>
          <Input id="organization-name" {...register('name', { required: true })} placeholder={t('create.namePlaceholder')} />
        </FormField>
        <FormField label={t('create.descriptionLabel')} htmlFor="organization-description">
          <Textarea id="organization-description" {...register('description')} placeholder={t('create.descriptionPlaceholder')} rows={3} />
        </FormField>
      </form>
    </RecordDialog>
  );
};
