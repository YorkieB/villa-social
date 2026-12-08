import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HeroIcon } from '@components/ui/hero-icon';

type GifResult = {
  id: string;
  title: string;
  media_formats: {
    tinygif: { url: string };
    gif: { url: string };
  };
};

type GifPickerProps = {
  onGifSelect: (url: string, previewUrl: string) => void;
  onClose: () => void;
  placement?: 'bottom' | 'top';
};

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function GifPicker({
  onGifSelect,
  onClose,
  placement = 'bottom'
}: GifPickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );

  const pickerWidth = 320;
  const pickerHeight = 320;

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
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
  }, [placement]);

  useEffect(() => {
    const handler = (e: MouseEvent): void => {
      const target = e.target as Node;
      if (
        pickerRef.current &&
        !pickerRef.current.contains(target) &&
        !anchorRef.current?.parentElement?.contains(target)
      ) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Load trending GIFs on open
  useEffect(() => {
    void fetchGifs('music');
  }, []);

  const fetchGifs = async (q: string): Promise<void> => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gifs?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results: GifResult[] };
      setGifs(data.results ?? []);
    } catch {
      setGifs([]);
    }
    setLoading(false);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const val = e.target.value;
    setQuery(val);
    if (val.length > 1) void fetchGifs(val);
    else if (val.length === 0) void fetchGifs('music');
  };

  const pickerNode = (
    <div
      ref={pickerRef}
      style={
        coords
          ? { position: 'fixed', top: coords.top, left: coords.left, zIndex: 9999 }
          : { position: 'fixed', top: -9999, left: -9999, zIndex: 9999 }
      }
      className='flex w-80 max-w-[calc(100vw-1rem)] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-2xl dark:border-dark-border'
    >
      {/* Branding + Search */}
      <div className='flex items-center justify-between border-b border-light-border/60 px-3 py-1.5 dark:border-dark-border/60'>
        <span className='text-[11px] font-bold uppercase tracking-wider text-main-accent'>
          Villa Social Originals
        </span>
        <span className='text-[10px] text-light-secondary dark:text-dark-secondary'>
          GIFs
        </span>
      </div>
      <div className='flex items-center gap-2 border-b border-light-border px-3 py-2 dark:border-dark-border'>
        <HeroIcon
          className='h-4 w-4 text-main-accent'
          iconName='MagnifyingGlassIcon'
        />
        <input
          className='flex-1 bg-transparent text-sm text-light-primary placeholder-light-secondary outline-none dark:text-dark-primary dark:placeholder-dark-secondary'
          placeholder='Search GIFs…'
          value={query}
          onChange={handleSearch}
          autoFocus
        />
      </div>

      {/* Grid */}
      <div className='grid max-h-60 grid-cols-2 gap-1 overflow-y-auto p-2'>
        {loading && (
          <div className='col-span-2 flex justify-center py-6'>
            <span className='text-xs text-amber-500'>Loading…</span>
          </div>
        )}
        {!loading && gifs.length === 0 && (
          <div className='col-span-2 px-3 py-6 text-center text-xs text-light-secondary dark:text-dark-secondary'>
            No GIFs found for &ldquo;{query}&rdquo;.
          </div>
        )}
        {!loading &&
          gifs.map((gif) => (
            <button
              key={gif.id}
              type='button'
              className='overflow-hidden rounded-lg hover:opacity-90 active:opacity-75'
              onClick={() =>
                onGifSelect(
                  gif.media_formats.gif.url,
                  gif.media_formats.tinygif.url
                )
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gif.media_formats.tinygif.url}
                alt={gif.title}
                className='h-24 w-full object-cover'
                loading='lazy'
              />
            </button>
          ))}
      </div>

      <p className='border-t border-light-border px-3 py-1 text-center text-[10px] text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
        Powered by GIPHY
      </p>
    </div>
  );

  return (
    <>
      <span ref={anchorRef} className='hidden' aria-hidden='true' />
      {typeof document !== 'undefined'
        ? createPortal(pickerNode, document.body)
        : null}
    </>
  );
}
