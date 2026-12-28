import i18n from '@/i18n';
import type { Database } from '@/integrations/supabase/types';

export type FabricQuality = Database['public']['Enums']['fabric_quality'];

const QUALITIES: FabricQuality[] = ['A', 'B', 'C', 'D', 'defective'];

// Labels follow the Interface Locale, so read them while rendering
export const qualityLabel = (quality: string): string => {
  const known = QUALITIES.find((value) => value === quality);
  return known ? i18n.t(`terms:quality.${known}`) : quality;
};

export const qualityOptions = (): { value: FabricQuality; label: string }[] =>
  QUALITIES.map((value) => ({ value, label: qualityLabel(value) }));
