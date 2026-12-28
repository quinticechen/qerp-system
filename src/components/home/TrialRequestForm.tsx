import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { TFunction } from 'i18next';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ConsentCheckbox } from '@/components/legal/ConsentCheckbox';
import { usePublicPage } from '@/hooks/usePublicPage';
import { COMPANY_SIZES, TrialRequestError, useTrialRequest } from '@/hooks/useTrialRequest';

const COMPANY_SIZE_KEYS = { '1-10': 'small', '11-50': 'medium', '51-200': 'large', '201+': 'huge' } as const;

// Mirrors the checks on public.trial_requests.
const trialRequestSchema = (t: TFunction<'public'>) => z.object({
  contactName: z.string().trim().min(1, t('trial.errors.name')).max(50, t('trial.errors.nameLength')),
  phone: z.string().trim().regex(/^[0-9+()\- ]{8,20}$/, t('trial.errors.phone')),
  companyName: z.string().trim().min(1, t('trial.errors.company')).max(100, t('trial.errors.companyLength')),
  email: z.union([z.literal(''), z.string().trim().email(t('trial.errors.email')).max(254)]),
  companySize: z.enum(COMPANY_SIZES).optional(),
  note: z.string().max(1000, t('trial.errors.noteLength')),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string(),
  consent: z.literal(true),
});

type TrialRequestValues = z.infer<ReturnType<typeof trialRequestSchema>>;

interface TrialRequestFormProps {
  onSubmitted: () => void;
}

interface TrialRequestFormInput extends Omit<TrialRequestValues, 'consent'> {
  consent: boolean;
}

export function TrialRequestForm({ onSubmitted }: TrialRequestFormProps) {
  const { t, locale } = usePublicPage();
  const trialRequest = useTrialRequest();
  const form = useForm<TrialRequestFormInput>({
    resolver: zodResolver(trialRequestSchema(t)),
    defaultValues: { contactName: '', phone: '', companyName: '', email: '', companySize: undefined, note: '', website: '', consent: false },
  });

  const onSubmit = async (values: TrialRequestFormInput) => {
    if (values.website) {
      onSubmitted();
      return;
    }
    try {
      await trialRequest.mutateAsync({
        contactName: values.contactName ?? '',
        phone: values.phone ?? '',
        companyName: values.companyName ?? '',
        email: values.email,
        companySize: values.companySize,
        note: values.note,
      });
      onSubmitted();
    } catch (error) {
      form.setError('root', { message: t(`trial.errors.${error instanceof TrialRequestError ? error.reason : 'failed'}`) });
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="contactName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('trial.name')} *</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder={t('trial.namePlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('trial.phone')} *</FormLabel>
                <FormControl>
                  <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="0912-345-678" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('trial.company')} *</FormLabel>
              <FormControl>
                <Input autoComplete="organization" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('trial.email')}</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="name@company.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="companySize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('trial.size')}</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('trial.sizePlaceholder')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {COMPANY_SIZES.map((size) => (
                      <SelectItem key={size} value={size}>{t(`trial.sizes.${COMPANY_SIZE_KEYS[size]}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('trial.note')}</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder={t('trial.notePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label>
            {t('trial.website')}
            <input tabIndex={-1} autoComplete="off" {...form.register('website')} />
          </label>
        </div>

        <FormField
          control={form.control}
          name="consent"
          render={({ field, fieldState }) => (
            <ConsentCheckbox
              text="trial"
              locale={locale}
              checked={field.value}
              onChange={(checked) => form.setValue('consent', checked, { shouldValidate: form.formState.isSubmitted })}
              missing={!!fieldState.error}
            />
          )}
        />

        {form.formState.errors.root && (
          <p role="alert" className="text-sm font-medium text-destructive">{form.formState.errors.root.message}</p>
        )}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
        >
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('trial.submit')}
        </Button>
        <p className="text-center text-xs text-slate-500">{t('trial.hint')}</p>
      </form>
    </Form>
  );
}
