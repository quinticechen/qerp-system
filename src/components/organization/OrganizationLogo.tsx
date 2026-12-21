import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { organizationLogoUrl } from '@/lib/api/organization';
import { cn } from '@/lib/utils';

interface OrganizationLogoProps {
  // Path in the organization-logos bucket, or a local preview URL (blob:) while editing
  logoPath?: string | null;
  previewUrl?: string | null;
  name: string;
  className?: string;
}

/** The organization's logo, or the default building icon when there is none (or it fails to load). */
export const OrganizationLogo = ({ logoPath, previewUrl, name, className = 'h-4 w-4' }: OrganizationLogoProps) => {
  const src = previewUrl ?? (logoPath ? organizationLogoUrl(logoPath) : null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) return <Building2 className={className} aria-hidden="true" />;
  return (
    <img
      src={src}
      alt={`${name} 標誌`}
      className={cn('object-contain', className)}
      onError={() => setFailedSrc(src)}
    />
  );
};
