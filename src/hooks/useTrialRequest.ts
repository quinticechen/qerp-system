import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201+'] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

export interface TrialRequestInput {
  contactName: string;
  phone: string;
  companyName: string;
  email?: string;
  companySize?: CompanySize;
  note?: string;
}

/** Why a request can't be saved; the form shows the text for it (public:trial.errors). */
export class TrialRequestError extends Error {
  constructor(readonly reason: 'throttled' | 'failed') {
    super(reason);
  }
}

const emptyToNull = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export const submitTrialRequest = async (input: TrialRequestInput): Promise<void> => {
  // No .select(): clients may insert requests but never read them back.
  const { error } = await supabase.from('trial_requests').insert({
    contact_name: input.contactName.trim(),
    phone: input.phone.trim(),
    company_name: input.companyName.trim(),
    email: emptyToNull(input.email),
    company_size: input.companySize ?? null,
    note: emptyToNull(input.note),
  });
  if (!error) return;
  // PT429: the database rate limit (private.trial_requests_throttle)
  throw new TrialRequestError(error.code === 'PT429' ? 'throttled' : 'failed');
};

/** Saves a free-trial request from the public Home page (table trial_requests, insert-only). */
export const useTrialRequest = () => useMutation({ mutationFn: submitTrialRequest });
