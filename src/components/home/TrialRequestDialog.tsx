import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePublicPage } from '@/hooks/usePublicPage';
import { TrialRequestForm } from './TrialRequestForm';
import { TrialRequestThanks } from './TrialRequestThanks';

interface TrialRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Free trial: request form first, then the thank-you message in the same dialog. */
export function TrialRequestDialog({ open, onOpenChange }: TrialRequestDialogProps) {
  const { t } = usePublicPage();
  const [submitted, setSubmitted] = useState(false);

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) setSubmitted(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {submitted ? (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>{t('trial.thanksTitle')}</DialogTitle>
              <DialogDescription>{t('trial.thanksBody')}</DialogDescription>
            </DialogHeader>
            <TrialRequestThanks onClose={() => handleOpenChange(false)} />
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">{t('trial.title')}</DialogTitle>
              <DialogDescription>{t('trial.body')}</DialogDescription>
            </DialogHeader>
            <TrialRequestForm onSubmitted={() => setSubmitted(true)} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
