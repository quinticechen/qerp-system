import { cn } from '@/lib/utils';

/** The QERP icon: the same file as the browser tab, so replacing public/favicon.ico changes both. Always beside the name, so it has no alt text. */
export function BrandIcon({ className }: { className?: string }) {
  return <img src="/favicon.ico" alt="" width={606} height={606} className={cn('shrink-0', className)} />;
}
