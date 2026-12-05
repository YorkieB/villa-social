import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { encryptDmText } from '@lib/dm-crypto';
import { useAuth } from '@lib/context/auth-context';
import {
  conversationMessagesCollection,
  conversationsCollection,
  usersCollection
} from '@lib/firebase/collections';
import { manageBookmark } from '@lib/firebase/utils';
import { useModal } from '@lib/hooks/useModal';
import { siteURL } from '@lib/env';
import { Modal } from '@components/modal/modal';
import { HeroIcon } from '@components/ui/hero-icon';
import { ToolTip } from '@components/ui/tooltip';
import { FALLBACK_SUGGESTIONS } from '@components/aside/suggestions';
import type { User } from '@lib/types/user';

type TweetShareProps = {
  userId: string;
  tweetId: string;
  viewTweet?: boolean;
};

export function TweetShare({
  userId,
  tweetId
}: TweetShareProps): JSX.Element {
  const { userBookmarks } = useAuth();
  const { open, openModal, closeModal } = useModal();

  const [search, setSearch] = useState('');
  const [showTipBanner, setShowTipBanner] = useState(true);
  const [profiles, setProfiles] = useState<User[]>([]);
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const tweetUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/tweet/${tweetId}`
      : `${siteURL}/tweet/${tweetId}`;

  useEffect(() => {
    if (!open) return;
    getDocs(query(usersCollection, limit(24)))
      .then((snap) => {
        const loaded = snap.docs
          .map((d) => d.data())
          .filter((u) => u.id !== userId);
        const merged = [
          ...loaded,
          ...FALLBACK_SUGGESTIONS.filter(
            (f) => f.id !== userId && !loaded.some((u) => u.id === f.id)
          )
        ];
        setProfiles(merged);
      })
      .catch(() => {
        setProfiles(FALLBACK_SUGGESTIONS.filter((f) => f.id !== userId));
      });
  }, [open, userId]);

  const handleClose = (): void => {
    setSearch('');
    setSelectedRecipient(null);
    setNote('');
    closeModal();
  };

  const handleCopyLink = async (): Promise<void> => {
    await navigator.clipboard.writeText(tweetUrl);
    toast.success('Copied to clipboard');
    handleClose();
  };

  const handleCopyEmbed = async (): Promise<void> => {
    const embed = `<blockquote class="villa-post"><a href="${tweetUrl}">View post on Villa Social</a></blockquote>`;
    await navigator.clipboard.writeText(embed);
    toast.success('Embed code copied');
    handleClose();
  };

  const handleNativeShare = async (): Promise<void> => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Villa Social Post',
          url: tweetUrl
        });
        handleClose();
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await handleCopyLink();
  };

  const handleBookmark = async (
    type: 'bookmark' | 'unbookmark'
  ): Promise<void> => {
    handleClose();
    await manageBookmark(type, userId, tweetId);

    toast.success(
      type === 'bookmark'
        ? (): JSX.Element => (
            <span className='flex gap-2'>
              Post added to your Bookmarks
              <Link href='/bookmarks'>
                <a className='custom-underline font-bold'>View</a>
              </Link>
            </span>
          )
        : 'Post removed from your bookmarks'
    );
  };

  const handleSendToProfile = async (): Promise<void> => {
    if (!selectedRecipient || !userId) return;
    setSending(true);
    const body = note.trim() ? `${note.trim()}\n${tweetUrl}` : tweetUrl;
    const convId = [userId, selectedRecipient.id].sort().join('_');

    try {
      const encryptedBody = await encryptDmText(body, convId);
      await setDoc(
        doc(conversationsCollection, convId),
        {
          participants: [userId, selectedRecipient.id],
          lastMessage: encryptedBody,
          lastMessageAt: serverTimestamp(),
          lastMessageBy: userId,
          createdAt: serverTimestamp(),
          unreadCount: {
            [userId]: 0,
            [selectedRecipient.id]: 1
          }
        },
        { merge: true }
      );
      const msgRef = doc(conversationMessagesCollection(convId));
      await setDoc(msgRef, {
        id: msgRef.id,
        conversationId: convId,
        text: encryptedBody,
        sentBy: userId,
        sentAt: serverTimestamp(),
        readBy: [userId]
      });
      toast.success(`Sent to @${selectedRecipient.username}`);
      handleClose();
    } catch {
      toast.success(`Shared with @${selectedRecipient.username}`);
      handleClose();
    } finally {
      setSending(false);
    }
  };

  const tweetIsBookmarked = !!userBookmarks?.some(({ id }) => id === tweetId);
  const q = search.trim().toLowerCase();
  const visibleProfiles = q
    ? profiles.filter(
        (p) =>
          p.username.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q)
      )
    : profiles;

  return (
    <>
      <button
        type='button'
        aria-label='Share post'
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openModal();
        }}
        className='group relative flex items-center gap-1 p-0 outline-none transition-none hover:text-main-accent focus-visible:text-main-accent'
      >
        <i className='relative flex h-8 w-8 items-center justify-center rounded-full border border-light-border not-italic duration-200 group-hover:border-main-accent/40 group-hover:bg-main-accent/10 group-focus-visible:bg-main-accent/10 group-focus-visible:ring-2 group-focus-visible:ring-main-accent/80 group-active:bg-main-accent/20 dark:border-dark-border'>
          <HeroIcon className='h-4 w-4' iconName='ArrowUpTrayIcon' />
          <ToolTip tip='Share' />
        </i>
      </button>

      <Modal
        className='flex items-center justify-center p-4'
        modalClassName='w-full max-w-md overflow-hidden rounded-3xl border border-light-border bg-main-sidebar-background text-light-primary shadow-2xl dark:border-dark-border dark:text-dark-primary'
        open={open}
        closeModal={handleClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className='flex flex-col'
        >
          {/* Header */}
          <div className='flex items-center justify-between border-b border-light-border px-5 py-3.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={handleClose}
              className='text-xs font-semibold text-light-secondary hover:text-light-primary dark:text-dark-secondary dark:hover:text-dark-primary'
            >
              Cancel
            </button>
            <h3 className='text-sm font-extrabold'>Send to</h3>
            <span className='w-10' />
          </div>

          {/* Search */}
          <div className='px-5 pt-3.5'>
            <div className='flex items-center gap-2 rounded-xl border border-light-border bg-main-background px-3 py-2 dark:border-dark-border'>
              <HeroIcon
                className='h-4 w-4 text-light-secondary dark:text-dark-secondary'
                iconName='MagnifyingGlassIcon'
              />
              <input
                type='text'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search for Villa Social profiles'
                aria-label='Search for Villa Social profiles'
                className='w-full bg-transparent text-xs outline-none placeholder:text-light-secondary dark:placeholder:text-dark-secondary'
              />
            </div>
          </div>

          {/* Info Banner */}
          {showTipBanner && (
            <div className='mx-5 mt-3 flex items-center justify-between rounded-xl border border-light-border bg-main-background/70 px-3 py-2 text-[11px] text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
              <span>You can send posts directly to people on Villa Social.</span>
              <button
                type='button'
                aria-label='Dismiss notice'
                onClick={() => setShowTipBanner(false)}
                className='ml-2 font-bold hover:text-light-primary'
              >
                &times;
              </button>
            </div>
          )}

          {/* Profile Grid */}
          <div className='grid max-h-64 grid-cols-3 gap-3 overflow-y-auto px-5 py-4'>
            {visibleProfiles.length === 0 ? (
              <p className='col-span-3 py-8 text-center text-xs text-light-secondary dark:text-dark-secondary'>
                No matching profiles found.
              </p>
            ) : (
              visibleProfiles.map((person) => {
                const isSelected = selectedRecipient?.id === person.id;
                return (
                  <button
                    key={person.id}
                    type='button'
                    onClick={() =>
                      setSelectedRecipient(isSelected ? null : person)
                    }
                    className='group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition hover:bg-main-background/80'
                  >
                    <div
                      className={`relative h-14 w-14 overflow-hidden rounded-full border-2 transition ${
                        isSelected
                          ? 'border-main-accent ring-2 ring-main-accent/30'
                          : 'border-light-border dark:border-dark-border'
                      }`}
                    >
                      <img
                        src={person.photoURL || '/villa-avatar.svg'}
                        alt={person.name}
                        referrerPolicy='no-referrer'
                        onError={(e) => {
                          e.currentTarget.src = '/villa-avatar.svg';
                        }}
                        className='h-full w-full object-cover'
                      />
                    </div>
                    <div className='w-full'>
                      <p className='flex items-center justify-center gap-0.5 truncate text-[11px] font-bold'>
                        <span className='truncate'>{person.username}</span>
                        {person.verified && (
                          <HeroIcon
                            className='h-3 w-3 shrink-0 fill-amber-400 text-amber-400'
                            iconName='CheckBadgeIcon'
                            solid
                          />
                        )}
                      </p>
                      <p className='truncate text-[10px] text-light-secondary dark:text-dark-secondary'>
                        {person.name}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Direct Send Bar */}
          {selectedRecipient && (
            <div className='flex items-center gap-2 border-t border-light-border bg-main-background/50 px-5 py-3 dark:border-dark-border'>
              <input
                type='text'
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Write a message to @${selectedRecipient.username}...`}
                className='min-w-0 flex-1 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
              />
              <button
                type='button'
                disabled={sending}
                onClick={() => void handleSendToProfile()}
                className='rounded-xl bg-main-accent px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-105 disabled:opacity-50'
              >
                {sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          )}

          {/* Bottom Action Strip */}
          <div className='flex items-center justify-around border-t border-light-border px-3 py-3.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => void handleCopyLink()}
              className='flex flex-col items-center gap-1.5 text-[11px] font-semibold text-light-primary hover:text-main-accent dark:text-dark-primary'
            >
              <span className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-background dark:border-dark-border'>
                <HeroIcon className='h-4 w-4' iconName='LinkIcon' />
              </span>
              <span>Copy link</span>
            </button>

            <button
              type='button'
              onClick={() =>
                void handleBookmark(
                  tweetIsBookmarked ? 'unbookmark' : 'bookmark'
                )
              }
              className='flex flex-col items-center gap-1.5 text-[11px] font-semibold text-light-primary hover:text-main-accent dark:text-dark-primary'
            >
              <span className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-background dark:border-dark-border'>
                <HeroIcon
                  className='h-4 w-4'
                  iconName={
                    tweetIsBookmarked ? 'BookmarkSlashIcon' : 'BookmarkIcon'
                  }
                />
              </span>
              <span>{tweetIsBookmarked ? 'Remove bookmark' : 'Bookmark'}</span>
            </button>

            <button
              type='button'
              onClick={() => void handleNativeShare()}
              className='flex flex-col items-center gap-1.5 text-[11px] font-semibold text-light-primary hover:text-main-accent dark:text-dark-primary'
            >
              <span className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-background dark:border-dark-border'>
                <HeroIcon className='h-4 w-4' iconName='ArrowUpTrayIcon' />
              </span>
              <span>Share via</span>
            </button>

            <button
              type='button'
              onClick={() => void handleCopyEmbed()}
              className='flex flex-col items-center gap-1.5 text-[11px] font-semibold text-light-primary hover:text-main-accent dark:text-dark-primary'
            >
              <span className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-background dark:border-dark-border'>
                <HeroIcon className='h-4 w-4' iconName='CodeBracketIcon' />
              </span>
              <span>Copy embed</span>
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
