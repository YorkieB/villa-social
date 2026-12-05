import { useEffect, useMemo, useState } from 'react';
import { limit, query } from 'firebase/firestore';
import { useCollection } from '@lib/hooks/useCollection';
import { usersCollection } from '@lib/firebase/collections';
import { CUSTOM_EMOJI_MAP } from '@lib/custom-emojis';
import TextArea from 'react-textarea-autosize';
import { motion } from 'framer-motion';
import { useModal } from '@lib/hooks/useModal';
import { Modal } from '@components/modal/modal';
import { ActionModal } from '@components/modal/action-modal';
import { HeroIcon } from '@components/ui/hero-icon';
import { Button } from '@components/ui/button';
import type {
  ReactNode,
  RefObject,
  ChangeEvent,
  KeyboardEvent,
  ClipboardEvent
} from 'react';
import type { Variants } from 'framer-motion';

type InputFormProps = {
  modal?: boolean;
  formId: string;
  loading: boolean;
  visited: boolean;
  reply?: boolean;
  children: ReactNode;
  inputRef: RefObject<HTMLTextAreaElement>;
  inputValue: string;
  replyModal?: boolean;
  isValidTweet: boolean;
  isUploadingImages: boolean;
  sendTweet: () => Promise<void>;
  handleFocus: () => void;
  discardTweet: () => void;
  handleChange: ({
    target: { value }
  }: ChangeEvent<HTMLTextAreaElement>) => void;
  handleImageUpload: (
    e: ChangeEvent<HTMLInputElement> | ClipboardEvent<HTMLTextAreaElement>
  ) => void;
  onSelectSuggestion?: (replacement: string) => void;
};

const HASHTAG_SUGGESTIONS = [
  'KMRecords',
  'TonightSingle',
  'VillaRadio',
  'Acoustic',
  'Songwriting',
  'NewMusic',
  'LiveGigs'
];

const variants: Variants[] = [
  {
    initial: { y: -25, opacity: 0 },
    animate: { y: 0, opacity: 1, transition: { type: 'spring' } }
  },
  {
    initial: { x: 25, opacity: 0 },
    animate: { x: 0, opacity: 1, transition: { type: 'spring' } }
  }
];

export const [fromTop, fromBottom] = variants;

export function InputForm({
  modal,
  reply,
  formId,
  loading,
  visited,
  children,
  inputRef,
  replyModal,
  inputValue,
  isValidTweet,
  isUploadingImages,
  sendTweet,
  handleFocus,
  discardTweet,
  handleChange,
  handleImageUpload,
  onSelectSuggestion
}: InputFormProps): JSX.Element {
  const { open, openModal, closeModal } = useModal();
  const [audience, setAudience] = useState<'Everyone' | 'Connected' | 'Circle Members'>('Everyone');
  const [showAudienceMenu, setShowAudienceMenu] = useState(false);
  const [replyRule, setReplyRule] = useState<'Everyone can reply' | 'Connected people' | 'Only people you mention'>('Everyone can reply');
  const [showReplyMenu, setShowReplyMenu] = useState(false);

  useEffect(() => handleShowHideNav(true), []);

  const handleKeyboardShortcut = ({
    key,
    ctrlKey
  }: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (!modal && key === 'Escape')
      if (isValidTweet) {
        inputRef.current?.blur();
        openModal();
      } else discardTweet();
    else if (ctrlKey && key === 'Enter' && isValidTweet) void sendTweet();
  };

  const handleShowHideNav = (blur?: boolean) => (): void => {
    const sidebar = document.getElementById('sidebar') as HTMLElement;

    if (!sidebar) return;

    if (blur) {
      setTimeout(() => (sidebar.style.opacity = ''), 200);
      return;
    }

    if (window.innerWidth < 500) sidebar.style.opacity = '0';
  };

  const handleFormFocus = (): void => {
    handleShowHideNav()();
    handleFocus();
  };

  const handleClose = (): void => {
    discardTweet();
    closeModal();
  };

  const isVisibilityShown = visited && !reply && !replyModal && !loading;

  const { data: liveUsers } = useCollection(query(usersCollection, limit(100)), {
    allowNull: true
  });

  const activeTokenMatch = inputValue.match(/(^|\s)([@#][a-zA-Z0-9_.-]*)$/);
  const activeToken = activeTokenMatch ? activeTokenMatch[2] : '';
  const mentionQuery = activeToken.startsWith('@')
    ? activeToken.slice(1).toLowerCase()
    : '';
  const mentionMatches = useMemo(() => {
    if (!activeToken.startsWith('@') || !liveUsers?.length) return [];
    return liveUsers
      .filter(
        (u) =>
          u.username?.toLowerCase().includes(mentionQuery) ||
          u.name?.toLowerCase().includes(mentionQuery)
      )
      .slice(0, 6)
      .map((u) => ({ username: u.username, name: u.name }));
  }, [activeToken, liveUsers, mentionQuery]);
  const hashtagMatches = activeToken.startsWith('#')
    ? HASHTAG_SUGGESTIONS.filter((t) =>
        t.toLowerCase().includes(activeToken.slice(1).toLowerCase())
      )
    : [];
  const detectedTags = inputValue.match(/(#[a-zA-Z0-9_]+|@[a-zA-Z0-9_.-]+)/g) ?? [];
  const detectedCustomEmojis = useMemo(() => {
    const tokens = inputValue.match(/:[a-zA-Z0-9_]+:/g) ?? [];
    return tokens
      .map((tok) => ({ tok, emoji: CUSTOM_EMOJI_MAP[tok.slice(1, -1)] }))
      .filter(
        (x): x is { tok: string; emoji: NonNullable<typeof x.emoji> } =>
          Boolean(x.emoji)
      );
  }, [inputValue]);

  return (
    <div className='flex min-h-[48px] w-full flex-col justify-center gap-4'>
      <Modal
        modalClassName='max-w-xs bg-main-background w-full p-8 rounded-2xl'
        open={open}
        closeModal={closeModal}
      >
        <ActionModal
          title='Discard post?'
          description='This can’t be undone and you’ll lose your draft.'
          mainBtnClassName='bg-accent-red hover:bg-accent-red/90 active:bg-accent-red/75'
          mainBtnLabel='Discard'
          action={handleClose}
          closeModal={closeModal}
        />
      </Modal>
      <div className='flex flex-col gap-6'>
        {isVisibilityShown && (
          <div className='relative self-start'>
            <motion.button
              type='button'
              onClick={() => {
                setShowAudienceMenu((v) => !v);
                setShowReplyMenu(false);
              }}
              className='custom-button accent-tab accent-bg-tab flex cursor-pointer items-center gap-1
                         border border-light-line-reply py-0.5 px-3 text-main-accent
                         hover:bg-main-accent/10 active:bg-main-accent/20 dark:border-light-secondary'
              {...fromTop}
            >
              <p className='font-bold'>{audience}</p>
              <HeroIcon className='h-4 w-4' iconName='ChevronDownIcon' />
            </motion.button>
            {showAudienceMenu && (
              <div className='absolute left-0 top-full z-50 mt-1.5 w-48 rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-xl dark:border-dark-border'>
                <p className='px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-light-secondary'>
                  Choose audience
                </p>
                {(['Everyone', 'Connected', 'Circle Members'] as const).map(
                  (opt) => (
                    <button
                      key={opt}
                      type='button'
                      onClick={() => {
                        setAudience(opt);
                        setShowAudienceMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors hover:bg-main-accent/10 ${
                        audience === opt
                          ? 'text-main-accent'
                          : 'text-light-primary dark:text-dark-primary'
                      }`}
                    >
                      <span>{opt}</span>
                      {audience === opt && (
                        <HeroIcon className='h-3.5 w-3.5' iconName='CheckIcon' />
                      )}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        )}
        <div className='relative flex flex-col gap-1.5'>
          <div className='flex items-center gap-3'>
            <TextArea
              id={formId}
              className='w-full min-w-0 resize-none bg-transparent text-xl outline-none
                         placeholder:text-light-secondary dark:placeholder:text-dark-secondary'
              value={inputValue}
              placeholder={
                reply || replyModal ? 'Post your reply' : "What's up?"
              }
              onBlur={handleShowHideNav(true)}
              minRows={loading ? 1 : modal && !isUploadingImages ? 3 : 1}
              maxRows={isUploadingImages ? 5 : 15}
              onFocus={handleFormFocus}
              onPaste={handleImageUpload}
              onKeyUp={handleKeyboardShortcut}
              onChange={handleChange}
              ref={inputRef}
            />
            {reply && !visited && (
              <Button
                className='cursor-pointer bg-main-accent px-4 py-1.5 font-bold text-white opacity-50'
                onClick={handleFocus}
              >
                Reply
              </Button>
            )}
          </div>

          {onSelectSuggestion &&
            (mentionMatches.length > 0 || hashtagMatches.length > 0) && (
              <div className='z-40 flex flex-wrap gap-1.5 rounded-xl border border-light-border bg-main-background p-2 shadow-sm dark:border-dark-border'>
                {mentionMatches.map((u) => (
                  <button
                    key={u.username}
                    type='button'
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectSuggestion(`@${u.username} `);
                    }}
                    className='inline-flex items-center gap-1 rounded-full border border-main-accent/40 bg-main-accent/10 px-2.5 py-1 text-xs font-bold text-main-accent hover:bg-main-accent hover:text-white'
                  >
                    <span>@{u.username}</span>
                    <span className='opacity-75'>({u.name})</span>
                  </button>
                ))}
                {hashtagMatches.map((tag) => (
                  <button
                    key={tag}
                    type='button'
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectSuggestion(`#${tag} `);
                    }}
                    className='inline-flex items-center rounded-full border border-main-accent/40 bg-main-accent/10 px-2.5 py-1 text-xs font-bold text-main-accent hover:bg-main-accent hover:text-white'
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

          {detectedCustomEmojis.length > 0 && (
            <div className='flex flex-wrap items-center gap-1.5 rounded-xl border border-light-border bg-main-background/70 px-2.5 py-1.5 dark:border-dark-border'>
              <span className='text-[11px] font-semibold text-light-secondary dark:text-dark-secondary'>
                Emoji preview:
              </span>
              {detectedCustomEmojis.map(({ emoji }, idx) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${emoji.id}-${idx}`}
                  src={emoji.imgUrl}
                  alt={emoji.names[0]}
                  className='inline-block h-7 w-7 object-contain'
                />
              ))}
            </div>
          )}

          {detectedTags.length > 0 && (
            <div className='flex flex-wrap gap-1.5'>
              {Array.from(new Set(detectedTags)).map((tok) => (
                <span
                  key={tok}
                  className='rounded-full bg-main-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-main-accent'
                >
                  {tok}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {children}
      {isVisibilityShown && (
        <motion.div
          className='relative flex border-b border-light-border pb-2 dark:border-dark-border'
          {...fromBottom}
        >
          <button
            type='button'
            onClick={() => {
              setShowReplyMenu((v) => !v);
              setShowAudienceMenu(false);
            }}
            className='custom-button accent-tab accent-bg-tab flex cursor-pointer items-center gap-1 py-0.5
                       px-3 text-main-accent hover:bg-main-accent/10 active:bg-main-accent/20'
          >
            <HeroIcon className='h-4 w-4' iconName='GlobeAmericasIcon' />
            <p className='font-bold'>{replyRule}</p>
            <HeroIcon className='h-3.5 w-3.5' iconName='ChevronDownIcon' />
          </button>
          {showReplyMenu && (
            <div className='absolute left-0 top-full z-50 mt-1 w-56 rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-xl dark:border-dark-border'>
              <p className='px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-light-secondary'>
                Who can reply?
              </p>
              {(
                [
                  'Everyone can reply',
                  'Connected people',
                  'Only people you mention'
                ] as const
              ).map((opt) => (
                <button
                  key={opt}
                  type='button'
                  onClick={() => {
                    setReplyRule(opt);
                    setShowReplyMenu(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors hover:bg-main-accent/10 ${
                    replyRule === opt
                      ? 'text-main-accent'
                      : 'text-light-primary dark:text-dark-primary'
                  }`}
                >
                  <span>{opt}</span>
                  {replyRule === opt && (
                    <HeroIcon className='h-3.5 w-3.5' iconName='CheckIcon' />
                  )}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
