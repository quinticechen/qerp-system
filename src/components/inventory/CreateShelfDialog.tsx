import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api/client';
import { useCreateShelf, type Shelf } from '@/hooks/useShelves';
import { RecordDialog } from '@/components/common/RecordDialog';
import { FormField } from '@/components/common/FormField';

interface CreateShelfDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingShelves: Shelf[];
}

// The same fields as the shelf's edit mode
export const CreateShelfDialog: React.FC<CreateShelfDialogProps> = ({ open, onOpenChange, existingShelves }) => {
  const { t } = useTranslation('shelf');
  const { toast } = useToast();
  const createShelf = useCreateShelf();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    if (!open) {
      setName('');
      setLocation('');
    }
  }, [open]);

  const trimmedName = name.trim();
  const isDuplicate = existingShelves.some((shelf) => shelf.name === trimmedName);

  const handleCreate = () => {
    if (!trimmedName || isDuplicate) return;
    createShelf.mutate(
      { name: trimmedName, location: location.trim() || undefined },
      {
        onSuccess: () => {
          toast({ title: t('createdTitle'), description: t('created', { name: trimmedName }) });
          onOpenChange(false);
        },
        onError: (error: Error) => {
          toast({ title: t('createError'), description: apiErrorMessage(error), variant: 'destructive' });
        },
      },
    );
  };

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      title={t('new')}
      description={t('createDescription')}
      onSubmit={handleCreate}
      submitting={createShelf.isPending}
      submitDisabled={!trimmedName || isDuplicate}
      submitLabel={t('add')}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label={t('name')} htmlFor="new-shelf-name" required error={isDuplicate ? t('duplicateName') : undefined}>
          <Input
            id="new-shelf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
            }}
            placeholder={t('nameExample')}
            autoFocus
          />
        </FormField>
        <FormField label={t('location')} htmlFor="new-shelf-location">
          <Input id="new-shelf-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('locationExample')} />
        </FormField>
      </div>
    </RecordDialog>
  );
};
