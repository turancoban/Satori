import type { ReactNode } from 'react';

interface MobileShellProps {
  children: ReactNode;
  className?: string;
}

export function MobileShell({ children, className = '' }: MobileShellProps) {
  return (
    <div className="min-h-dvh w-full flex justify-center bg-navy-950 md:py-5 md:px-4">
      <div
        className={`relative w-full max-w-[430px] min-h-dvh md:min-h-[min(860px,calc(100dvh-2.5rem))] md:max-h-[900px] flex flex-col bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950 md:rounded-[32px] md:border md:border-gold-500/20 md:shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-y-auto pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] px-4 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
