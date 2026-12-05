import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { Categories, type EmojiClickData } from 'emoji-picker-react';
import { CUSTOM_EMOJIS } from '@lib/custom-emojis';

const PICKER_CATEGORIES = [
  { category: Categories.CUSTOM, name: 'Originals' },
  { category: Categories.SUGGESTED, name: 'Frequently Used' },
  { category: Categories.SMILEYS_PEOPLE, name: 'Smileys & People' },
  { category: Categories.ANIMALS_NATURE, name: 'Animals & Nature' },
  { category: Categories.FOOD_DRINK, name: 'Food & Drink' },
  { category: Categories.TRAVEL_PLACES, name: 'Travel & Places' },
  { category: Categories.ACTIVITIES, name: 'Activities' },
  { category: Categories.OBJECTS, name: 'Objects' },
  { category: Categories.SYMBOLS, name: 'Symbols' },
  { category: Categories.FLAGS, name: 'Flags' }
];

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
  const pickerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );

  const pickerWidth = 300;
  const pickerHeight = 300;

  useLayoutEffect(() => {
    if (inline || typeof window === 'undefined') return;
    const updatePosition = (): void => {
      const parentRect = anchorRef.current?.parentElement?.getBoundingClientRect();
      if (!parentRect) return;

      const spaceBelow = window.innerHeight - parentRect.bottom - 12;
      const spaceAbove = parentRect.top - 12;

      let top: number;
      if (placement === 'bottom') {
        top =
          spaceBelow >= pickerHeight || spaceBelow >= spaceAbove
            ? parentRect.bottom + 8
            : Math.max(8, parentRect.top - pickerHeight - 8);
      } else {
        top =
          spaceAbove >= pickerHeight || spaceAbove >= spaceBelow
            ? Math.max(8, parentRect.top - pickerHeight - 8)
            : Math.min(
                window.innerHeight - pickerHeight - 8,
                parentRect.bottom + 8
              );
      }

      top = Math.max(8, Math.min(top, window.innerHeight - pickerHeight - 8));
      const left = Math.max(
        8,
        Math.min(parentRect.left, window.innerWidth - pickerWidth - 8)
      );
      setCoords({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [inline, placement]);

  useEffect(() => {
    function handleClick(e: MouseEvent): void {
      const target = e.target as Node;
      if (
        pickerRef.current &&
        !pickerRef.current.contains(target) &&
        !anchorRef.current?.parentElement?.contains(target)
      ) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  function handleEmojiClick(data: EmojiClickData): void {
    onEmojiClick(data.isCustom ? `:${data.unified}:` : data.emoji);
    onClose();
  }

  const pickerNode = (
    <div
      ref={pickerRef}
      style={
        inline
          ? undefined
          : coords
            ? { position: 'fixed', top: coords.top, left: coords.left, zIndex: 9999 }
            : { position: 'fixed', top: -9999, left: -9999, zIndex: 9999 }
      }
      className='max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-2xl dark:border-dark-border'
    >
      <EmojiPickerLib
        onEmojiClick={handleEmojiClick}
        theme={'dark' as never}
        skinTonesDisabled
        previewConfig={{ showPreview: false }}
        customEmojis={CUSTOM_EMOJIS}
        categories={PICKER_CATEGORIES}
        width={pickerWidth}
        height={pickerHeight}
      />
    </div>
  );

  if (inline) return pickerNode;

  return (
    <>
      <span ref={anchorRef} className='hidden' aria-hidden='true' />
      {typeof document !== 'undefined'
        ? createPortal(pickerNode, document.body)
        : null}
    </>
  );
}
