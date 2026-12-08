import { SWRConfig } from 'swr';
import { Toaster } from 'react-hot-toast';
import { fetchJSON } from '@lib/fetch';
import { WindowContextProvider } from '@lib/context/window-context';
import { Sidebar } from '@components/sidebar/sidebar';
import type { DefaultToastOptions } from 'react-hot-toast';
import type { LayoutProps } from './common-layout';

const toastOptions: DefaultToastOptions = {
  style: {
    color: 'white',
    borderRadius: '4px',
    backgroundColor: 'rgb(var(--main-accent))'
  },
  success: { duration: 4000 }
};

export function MainLayout({ children }: LayoutProps): JSX.Element {
  return (
    <div className='min-h-screen w-full overflow-x-hidden bg-main-background text-light-primary dark:text-dark-primary'>
      <WindowContextProvider>
        {/* 3-Column Bento Daylight Layout (Left Bento Rail + Joined Center Feed + Right Bento Widgets) */}
        <div className='mx-auto flex w-full max-w-[1280px] justify-center gap-0 px-3 pt-3 pb-20 xs:gap-5 xs:px-3 xs:py-4 sm:px-5'>
          <Sidebar />
          <SWRConfig value={{ fetcher: fetchJSON }}>{children}</SWRConfig>
        </div>
      </WindowContextProvider>

      <Toaster
        position='bottom-center'
        toastOptions={toastOptions}
        containerClassName='mb-12 xs:mb-0'
      />
    </div>
  );
}
