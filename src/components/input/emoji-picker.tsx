import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { EmojiClickData } from 'emoji-picker-react';

const EmojiPickerLib = dynamic(() => import('emoji-picker-react'), {
  ssr: false,
  loading: () => (
    <div className='flex h-64 w-72 items-center justify-center rounded-2xl bg-main-sidebar-background text-secondary'>
      Loading…
    </div>
  )
});

type EmojiPickerProps = {
  onEmojiClick: (emoji: string) => void;
  onClose: () => void;
  placement?: 'bottom' | 'top';
  inline?: boolean;
};

export function EmojiPicker({
  onEmojiClick,
  onClose,
  placement = 'bottom',
  inline = false
}: EmojiPickerProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  function handleEmojiClick(data: EmojiClickData): void {
    onEmojiClick(data.emoji);
    onClose();
  }

  return (
    <div
      ref={ref}
      className={
        inline
          ? 'max-h-[70vh] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-2xl dark:border-dark-border'
          : `absolute left-1/2 z-50 max-h-[70vh] max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-xl dark:border-dark-border sm:left-0 sm:translate-x-0 ${
              placement === 'top' ? 'bottom-10' : 'top-10'
            }`
      }
    >
      <EmojiPickerLib
        onEmojiClick={handleEmojiClick}
        theme={'dark' as never}
        skinTonesDisabled
        width={300}
        height={placement === 'top' ? 270 : 340}
      />
    </div>
  );
}
