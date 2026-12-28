import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePublicPage } from '@/hooks/usePublicPage';
import { cn } from '@/lib/utils';

/** The page's one main action, repeated down the page: start a free trial from the plans. */
export function TrialButton({ className }: { className?: string }) {
  const { t, path } = usePublicPage();
  return (
    <Button asChild size="lg" className={cn('group h-12 bg-indigo-600 px-8 text-base text-white hover:bg-indigo-700', className)}>
      <Link to={path('/pricing')}>
        {t('trialButton')}
        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </Button>
  );
}
