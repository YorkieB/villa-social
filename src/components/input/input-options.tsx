import { useRef, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@components/ui/button';
import { HeroIcon } from '@components/ui/hero-icon';
import { ToolTip } from '@components/ui/tooltip';
import { variants } from './input';
import { ProgressBar } from './progress-bar';
import { EmojiPicker } from './emoji-picker';
import { GifPicker } from './gif-picker';
import { PollInput } from './poll-input';
import type { ChangeEvent, ClipboardEvent } from 'react';
import type { ContentRating } from '@lib/types/tweet';
import type { PollData } from './poll-input';

export type PostDraft = {
  id: string;
  text: string;
  location?: string;
  updatedAt: string;
};

const POPULAR_LOCATIONS = [
  'London, United Kingdom',
  'Manchester, United Kingdom',
  'Birmingham, United Kingdom',
  'Leeds, United Kingdom',
  'Liverpool, United Kingdom',
  'Bristol, United Kingdom',
  'Edinburgh, United Kingdom',
  'Glasgow, United Kingdom',
  'Brighton, United Kingdom',
  'Cardiff, United Kingdom',
  'Marbella, Spain',
  'Madrid, Spain',
  'Barcelona, Spain',
  'Malaga, Spain',
  'Ibiza, Spain',
  'Los Angeles, USA',
  'New York, USA',
  'Miami, USA',
  'Nashville, USA',
  'Austin, USA',
  'Paris, France',
  'Rome, Italy',
  'Milan, Italy',
  'Amsterdam, Netherlands',
  'Berlin, Germany',
  'Dublin, Ireland',
  'Lisbon, Portugal',
  'Toronto, Canada',
  'Sydney, Australia',
  'Melbourne, Australia',
  'Tokyo, Japan',
  'Dubai, UAE'
];

type InputOptionsProps = {
  reply?: boolean;
  modal?: boolean;
  inputLimit: number;
  inputLength: number;
  isValidTweet: boolean;
  isCharLimitExceeded: boolean;
  handleImageUpload: (
    e: ChangeEvent<HTMLInputElement> | ClipboardEvent<HTMLTextAreaElement>
  ) => void;
  handleFileUpload?: (e: ChangeEvent<HTMLInputElement>) => void;
  onEmojiInsert?: (emoji: string) => void;
  onGifSelect?: (url: string, previewUrl: string) => void;
  onPollChange?: (poll: PollData | null) => void;
  onScheduleChange?: (date: string) => void;
  onLocationChange?: (location: string) => void;
  scheduledAt?: string;
  location?: string;
  drafts?: PostDraft[];
  onSaveDraft?: () => void;
  onLoadDraft?: (draft: PostDraft) => void;
  onDeleteDraft?: (id: string) => void;
  contentRating?: ContentRating;
  onContentRatingChange?: (rating: ContentRating) => void;
  canAddThread?: boolean;
  onAddThread?: () => void;
};

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function InputOptions({
  reply,
  modal,
  inputLimit,
  inputLength,
  isValidTweet,
  isCharLimitExceeded,
  handleImageUpload,
  handleFileUpload,
  onEmojiInsert,
  onGifSelect,
  onPollChange,
  onScheduleChange,
  onLocationChange,
  scheduledAt,
  location,
  drafts = [],
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  contentRating = 'general',
  onContentRatingChange,
  canAddThread = false,
  onAddThread
}: InputOptionsProps) {
  const inputFileRef = useRef<HTMLInputElement>(null);
  const attachFileRef = useRef<HTMLInputElement>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [showLocationInput, setShowLocationInput] = useState(false);
  const [locationDraft, setLocationDraft] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [activeLocationIdx, setActiveLocationIdx] = useState(-1);
  const [showDrafts, setShowDrafts] = useState(false);

  useEffect(() => {
    if (!showLocationInput) return;
    const q = locationDraft.trim();
    if (!q) {
      setLocationSuggestions([]);
      setLocationLoading(false);
      setActiveLocationIdx(-1);
      return;
    }

    const lower = q.toLowerCase();
    const localMatches = POPULAR_LOCATIONS.filter((place) =>
      place.toLowerCase().includes(lower)
    ).slice(0, 5);
    setLocationSuggestions(localMatches);
    setActiveLocationIdx(-1);

    if (q.length < 2) {
      setLocationLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLocationLoading(true);
      void (async (): Promise<void> => {
        try {
          const res = await fetch(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`,
            { signal: controller.signal }
          );
          if (!res.ok) return;
          const data = (await res.json()) as {
            features?: Array<{
              properties?: {
                name?: string;
                city?: string;
                state?: string;
                country?: string;
              };
            }>;
          };
          const remotePlaces = (data.features ?? [])
            .map((f) => {
              const p = f.properties ?? {};
              const parts = [p.name, p.city, p.state, p.country].filter(
                (v, i, arr): v is string =>
                  Boolean(v) && arr.indexOf(v) === i
              );
              return parts.slice(0, 3).join(', ');
            })
            .filter(Boolean);

          const merged: string[] = [];
          for (const item of [...localMatches, ...remotePlaces]) {
            if (!merged.some((m) => m.toLowerCase() === item.toLowerCase())) {
              merged.push(item);
            }
          }
          setLocationSuggestions(merged.slice(0, 6));
        } catch {
          // ignore abort / network errors; localMatches remain visible
        } finally {
          if (!controller.signal.aborted) {
            setLocationLoading(false);
          }
        }
      })();
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [locationDraft, showLocationInput]);

  const handleMediaClick = (): void => inputFileRef.current?.click();

  const handleEmojiClick = useCallback(
    (emoji: string): void => {
      onEmojiInsert?.(emoji);
      setShowEmoji(false);
    },
    [onEmojiInsert]
  );

  const handleGifSelect = useCallback(
    (url: string, preview: string): void => {
      onGifSelect?.(url, preview);
      setShowGif(false);
    },
    [onGifSelect]
  );

  const handleLocation = (): void => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      void (async (): Promise<void> => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = (await res.json()) as {
            address: {
              city?: string;
              town?: string;
              county?: string;
              country?: string;
            };
          };
          const place =
            data.address.city ??
            data.address.town ??
            data.address.county ??
            data.address.country ??
            `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
          onLocationChange?.(place);
        } catch {
          onLocationChange?.(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
      })();
    });
  };

  const handleScheduleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    onScheduleChange?.(e.target.value);
  };

  // Min datetime = now + 5 min
  const minDateTime = new Date(Date.now() + 5 * 60000)
    .toISOString()
    .slice(0, 16);

  return (
    <motion.div className='flex flex-col gap-2' {...variants}>
      {/* Poll UI */}
      {showPoll && onPollChange && <PollInput onPollChange={onPollChange} />}

      {/* Schedule picker */}
      {scheduledAt !== undefined && (
        <div className='flex items-center gap-2'>
          <HeroIcon
            className='h-4 w-4 text-amber-500'
            iconName='CalendarDaysIcon'
          />
          <input
            type='datetime-local'
            className='rounded-lg border border-[#2f2f3a] bg-[#1a1a24] px-3 py-1 text-xs text-white outline-none focus:border-amber-500'
            min={minDateTime}
            value={scheduledAt}
            onChange={handleScheduleChange}
          />
          {scheduledAt && (
            <button
              type='button'
              className='text-xs text-[#71767B] hover:text-red-400'
              onClick={() => onScheduleChange?.('')}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Location tag */}
      {location && (
        <div className='flex items-center gap-1.5 rounded-full border border-amber-500/30 px-3 py-1 text-xs text-amber-500 w-fit'>
          <HeroIcon className='h-3.5 w-3.5' iconName='MapPinIcon' />
          {location}
          <button
            type='button'
            className='ml-1 text-[#71767B] hover:text-red-400'
            onClick={() => onLocationChange?.('')}
          >
            ✕
          </button>
        </div>
      )}

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='relative flex items-center gap-0.5 text-main-accent xs:[&>button:nth-child(n+6)]:hidden md:[&>button]:!flex [&>button:nth-child(n+4)]:hidden'>
          <input
            className='hidden'
            type='file'
            accept='image/*,video/*'
            onChange={handleImageUpload}
            ref={inputFileRef}
            multiple
          />
          <input
            className='hidden'
            type='file'
            accept='audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.pdf,.doc,.docx,.txt,.csv,.zip,.json'
            onChange={(e) => handleFileUpload?.(e)}
            ref={attachFileRef}
            multiple
          />

          {/* Media */}
          <Button
            aria-label='Add media'
            className='accent-tab accent-bg-tab group relative rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
            onClick={handleMediaClick}
            type='button'
          >
            <HeroIcon className='h-5 w-5' iconName='PhotoIcon' />
            <ToolTip tip='Media' modal={modal} />
          </Button>

          {/* Attach File */}
          {handleFileUpload && (
            <Button
              aria-label='Attach file'
              className='accent-tab accent-bg-tab group relative rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => attachFileRef.current?.click()}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='PaperClipIcon' />
              <ToolTip tip='Attach file' modal={modal} />
            </Button>
          )}

          {/* GIF */}
          <div className='relative flex items-center'>
            <Button
              aria-label='Add GIF'
              className='accent-tab accent-bg-tab group relative flex h-9 w-9 items-center justify-center rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => {
                setShowGif((v) => !v);
                setShowEmoji(false);
              }}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='GifIcon' />
              <ToolTip tip='GIF' modal={modal} />
            </Button>
            {showGif && onGifSelect && (
              <GifPicker
                placement={modal ? 'top' : 'bottom'}
                onGifSelect={handleGifSelect}
                onClose={() => setShowGif(false)}
              />
            )}
          </div>

          {/* Poll — hidden in reply mode */}
          {!reply && (
            <Button
              aria-label='Add poll'
              className='accent-tab accent-bg-tab group relative rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => setShowPoll((v) => !v)}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='ChartBarIcon' />
              <ToolTip tip='Poll' modal={modal} />
            </Button>
          )}

          {/* Emoji */}
          <div className='relative flex items-center'>
            <Button
              aria-label='Add emoji'
              className='accent-tab accent-bg-tab group relative flex h-9 w-9 items-center justify-center rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => {
                setShowEmoji((v) => !v);
                setShowGif(false);
              }}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='FaceSmileIcon' />
              <ToolTip tip='Emoji' modal={modal} />
            </Button>
            {showEmoji && (
              <EmojiPicker
                placement={modal ? 'top' : 'bottom'}
                onEmojiClick={handleEmojiClick}
                onClose={() => setShowEmoji(false)}
              />
            )}
          </div>

          {/* Schedule — hidden in reply mode */}
          {!reply && (
            <Button
              aria-label='Schedule post'
              className='accent-tab accent-bg-tab group relative rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => onScheduleChange?.(scheduledAt ? '' : minDateTime)}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='CalendarDaysIcon' />
              <ToolTip tip='Schedule' modal={modal} />
            </Button>
          )}

          {/* Location */}
          <div className='relative flex items-center'>
            <Button
              aria-label='Add location'
              className='accent-tab accent-bg-tab group relative flex h-9 w-9 items-center justify-center rounded-full p-2 hover:bg-main-accent/10 active:bg-main-accent/20'
              onClick={() => {
                setLocationDraft(location || '');
                setShowLocationInput((v) => !v);
              }}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='MapPinIcon' />
              <ToolTip tip='Location' modal={modal} />
            </Button>
            {showLocationInput && (
              <div
                role='dialog'
                aria-label='Add location'
                className='absolute bottom-full right-0 z-50 mb-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-light-border bg-main-sidebar-background p-3 text-light-primary shadow-xl dark:border-dark-border dark:text-dark-primary'
              >
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-extrabold'>Add location</span>
                  <button
                    type='button'
                    onClick={() => setShowLocationInput(false)}
                    className='text-xs font-bold text-light-secondary hover:text-light-primary'
                  >
                    Done
                  </button>
                </div>
                <div className='flex gap-1.5'>
                  <input
                    type='text'
                    value={locationDraft}
                    onChange={(e) => setLocationDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown' && locationSuggestions.length > 0) {
                        e.preventDefault();
                        setActiveLocationIdx((prev) =>
                          prev < locationSuggestions.length - 1 ? prev + 1 : 0
                        );
                      } else if (
                        e.key === 'ArrowUp' &&
                        locationSuggestions.length > 0
                      ) {
                        e.preventDefault();
                        setActiveLocationIdx((prev) =>
                          prev > 0 ? prev - 1 : locationSuggestions.length - 1
                        );
                      } else if (e.key === 'Escape') {
                        setShowLocationInput(false);
                      } else if (e.key === 'Enter') {
                        e.preventDefault();
                        const chosen =
                          activeLocationIdx >= 0 &&
                          locationSuggestions[activeLocationIdx]
                            ? locationSuggestions[activeLocationIdx]
                            : locationDraft.trim();
                        onLocationChange?.(chosen);
                        setShowLocationInput(false);
                      }
                    }}
                    placeholder='Type a city or place...'
                    className='min-w-0 flex-1 rounded-lg border border-light-border bg-main-background px-2.5 py-1 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                  />
                  <button
                    type='button'
                    onClick={() => {
                      onLocationChange?.(locationDraft.trim());
                      setShowLocationInput(false);
                    }}
                    className='rounded-lg bg-main-accent px-2.5 py-1 text-xs font-bold text-white'
                  >
                    Set
                  </button>
                </div>
                {(locationSuggestions.length > 0 || locationLoading) && (
                  <ul
                    role='listbox'
                    aria-label='Location suggestions'
                    className='max-h-44 overflow-y-auto rounded-xl border border-light-border bg-main-background py-1 dark:border-dark-border'
                  >
                    {locationSuggestions.map((place, idx) => (
                      <li key={place}>
                        <button
                          type='button'
                          role='option'
                          aria-selected={idx === activeLocationIdx}
                          onClick={() => {
                            setLocationDraft(place);
                            onLocationChange?.(place);
                            setShowLocationInput(false);
                          }}
                          className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                            idx === activeLocationIdx
                              ? 'bg-main-accent/15 text-main-accent font-semibold'
                              : 'hover:bg-main-accent/10'
                          }`}
                        >
                          <HeroIcon
                            className='h-3.5 w-3.5 shrink-0 text-main-accent'
                            iconName='MapPinIcon'
                          />
                          <span className='truncate'>{place}</span>
                        </button>
                      </li>
                    ))}
                    {locationLoading && (
                      <li className='px-2.5 py-1 text-[11px] text-light-secondary dark:text-dark-secondary'>
                        Searching places...
                      </li>
                    )}
                  </ul>
                )}
                <button
                  type='button'
                  onClick={() => {
                    handleLocation();
                    setShowLocationInput(false);
                  }}
                  className='self-start text-[11px] font-semibold text-main-accent hover:underline'
                >
                  Use current device location
                </button>
              </div>
            )}
          </div>
        </div>

        <div className='ml-auto flex shrink-0 items-center gap-2'>
          {inputLength > 0 && (
            <motion.div
              className='flex items-center gap-2'
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <ProgressBar
                modal={modal}
                inputLimit={inputLimit}
                inputLength={inputLength}
                isCharLimitExceeded={isCharLimitExceeded}
              />
              {!reply && onAddThread && (
                <>
                  <i className='h-6 w-[1px] bg-light-border dark:bg-dark-border' />
                  <button
                    className='group relative flex h-8 w-8 items-center justify-center rounded-full border border-main-accent/40 bg-main-accent/10 text-main-accent transition hover:bg-main-accent/20 disabled:cursor-not-allowed disabled:opacity-40'
                    disabled={!canAddThread}
                    type='button'
                    aria-label='Add to thread'
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onAddThread();
                    }}
                  >
                    <HeroIcon className='h-4 w-4' iconName='PlusIcon' />
                    <ToolTip tip='Add to thread' modal={modal} />
                  </button>
                </>
              )}
            </motion.div>
          )}

          {!reply && (
            <div className='relative shrink-0'>
              <button
                type='button'
                onClick={() => setShowDrafts((v) => !v)}
                className='whitespace-nowrap rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs font-bold text-light-secondary transition-colors hover:border-main-accent/50 hover:text-main-accent dark:border-dark-border dark:text-dark-secondary'
              >
                Drafts{drafts.length > 0 ? ` (${drafts.length})` : ''}
              </button>
              {showDrafts && (
                <div
                  role='dialog'
                  aria-label='Post Drafts'
                  tabIndex={-1}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setShowDrafts(false);
                  }}
                  className='absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-light-border bg-main-sidebar-background p-3 shadow-xl dark:border-dark-border'
                >
                  <div className='mb-2 flex items-center justify-between'>
                    <span className='text-xs font-extrabold text-light-primary dark:text-dark-primary'>
                      Post Drafts
                    </span>
                    {isValidTweet && onSaveDraft && (
                      <button
                        type='button'
                        onClick={() => {
                          onSaveDraft();
                          setShowDrafts(false);
                        }}
                        className='rounded-full bg-main-accent px-2.5 py-1 text-[11px] font-bold text-white hover:brightness-95'
                      >
                        + Save Current
                      </button>
                    )}
                  </div>
                  {drafts.length === 0 ? (
                    <p className='py-3 text-center text-xs text-light-secondary dark:text-dark-secondary'>
                      No saved drafts yet.
                    </p>
                  ) : (
                    <div className='flex max-h-52 flex-col gap-1.5 overflow-y-auto'>
                      {drafts.map((d) => (
                        <div
                          key={d.id}
                          className='flex items-start justify-between gap-2 rounded-xl border border-light-border bg-main-background/70 p-2 text-xs dark:border-dark-border'
                        >
                          <button
                            type='button'
                            onClick={() => {
                              onLoadDraft?.(d);
                              setShowDrafts(false);
                            }}
                            className='min-w-0 flex-1 text-left'
                          >
                            <p className='truncate font-semibold text-light-primary dark:text-dark-primary'>
                              {d.text || '(Empty text)'}
                            </p>
                            <p className='text-[10px] text-light-secondary dark:text-dark-secondary'>
                              Saved {d.updatedAt}
                            </p>
                          </button>
                          <button
                            type='button'
                            onClick={() => onDeleteDraft?.(d.id)}
                            className='px-1 text-light-secondary hover:text-accent-red'
                            title='Delete draft'
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <Button
            type='submit'
            className='accent-tab rounded-xl bg-main-accent px-5 py-2 text-sm font-bold text-white shadow-sm
                       enabled:hover:bg-main-accent/90 enabled:active:bg-main-accent/75'
            disabled={!isValidTweet}
          >
            {reply ? 'Reply' : 'Post'}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
