import cn from 'clsx';
import type { ReactNode } from 'react';

type MainContainerProps = {
  children: ReactNode;
  className?: string;
};

export function MainContainer({
  children,
  className
}: MainContainerProps): JSX.Element {
  return (
    <main
      className={cn(
        `hover-animation flex min-h-screen min-w-0 flex-1 max-w-2xl flex-col
         overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background
         shadow-sm dark:border-dark-border`,
        className
      )}
    >
      {children}
    </main>
  );
}
