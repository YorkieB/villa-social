import { useWindow } from '@lib/context/window-context';
import { SearchBar } from './search-bar';
import { AsideFooter } from './aside-footer';
import type { ReactNode } from 'react';

type AsideProps = {
  children: ReactNode;
};

export function Aside({ children }: AsideProps): JSX.Element | null {
  const { width } = useWindow();

  if (width < 1024) return null;

  return (
    <aside className='hidden w-80 shrink-0 flex-col gap-4 lg:flex lg:w-[330px]'>
      <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-2 shadow-sm dark:border-dark-border'>
        <SearchBar />
      </div>
      {children}
      <AsideFooter />
    </aside>
  );
}
