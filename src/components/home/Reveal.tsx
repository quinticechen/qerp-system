import type { ReactNode } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { cn } from '@/lib/utils';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Milliseconds, to bring in neighbours one after another. */
  delay?: number;
}

/** Fades its content in, once, when it scrolls into view. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const { ref, revealed } = useReveal<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn('transition duration-700 ease-out', revealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0', className)}
    >
      {children}
    </div>
  );
}
