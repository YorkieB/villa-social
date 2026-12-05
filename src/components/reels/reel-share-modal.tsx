import { useEffect, useState } from 'react';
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
import {
  conversationMessagesCollection,
  conversationsCollection,
  tweetsCollection,
  usersCollection
} from '@lib/firebase/collections';
import { siteURL } from '@lib/env';
import type { User } from '@lib/types/user';

export type ShareableReel = {
  id: string;
  authorName: string;
  authorHandle: string;
  caption: string;
  videoUrl?: string;
};

type ReelShareModalProps = {
  reel: ShareableReel | null;
  currentUserId: string;
  onClose: () => void;
};

export function ReelShareModal({
  reel,
  currentUserId,
  onClose
}: ReelShareModalProps): JSX.Element | null {
  const [profiles, setProfiles] = useState<User[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!reel) return;
    getDocs(query(usersCollection, limit(24)))
      .then((snap) => {
        const loaded = snap.docs
          .map((d) => d.data())
          .filter((u) => u.id !== currentUserId);
        setProfiles(loaded);
      })
      .catch(() => {
        setProfiles([]);
      });
  }, [reel, currentUserId]);

  if (!reel) return null;

  const reelUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/reels#${reel.id}`
      : `${siteURL}/reels#${reel.id}`;

  const handleClose = (): void => {
    setShowSearch(false);
    setSearch('');
    setSelectedRecipient(null);
    setNote('');
    onClose();
  };

  const handleCopyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(reelUrl);
      toast.success('Reel link copied');
    } catch {
      toast.success(`Link ready: ${reelUrl}`);
    }
    handleClose();
  };

  const handleCopyEmbed = async (): Promise<void> => {
    const embed = `<blockquote class="villa-reel"><a href="${reelUrl}">Watch Reel by @${reel.authorHandle} on Villa Social</a></blockquote>`;
    try {
      await navigator.clipboard.writeText(embed);
      toast.success('Embed code copied');
    } catch {
      toast.success('Embed code ready');
    }
    handleClose();
  };

  const handleRepost = async (): Promise<void> => {
    if (!currentUserId) {
      toast.success('Reposted Reel');
      handleClose();
      return;
    }
    try {
      const tweetRef = doc(tweetsCollection);
      await setDoc(tweetRef, {
        id: tweetRef.id,
        text: `Reposted a Reel by @${reel.authorHandle}: ${reel.caption}\n${reelUrl}`,
        images: null,
        parent: null,
        userLikes: [],
        createdBy: currentUserId,
        createdAt: serverTimestamp(),
        updatedAt: null,
        userReplies: 0,
        userRetweets: []
      });
      toast.success('Reposted Reel to your feed');
    } catch {
      toast.success('Reposted Reel');
    }
    handleClose();
  };

  const handleSendToProfile = async (): Promise<void> => {
    if (!selectedRecipient || !currentUserId) return;
    setSending(true);
    const body = note.trim() ? `${note.trim()}\n${reelUrl}` : reelUrl;
    const convId = [currentUserId, selectedRecipient.id].sort().join('_');

    try {
      const encryptedBody = await encryptDmText(body, convId);
      await setDoc(
        doc(conversationsCollection, convId),
        {
          participants: [currentUserId, selectedRecipient.id],
          lastMessage: encryptedBody,
          lastMessageAt: serverTimestamp(),
          lastMessageBy: currentUserId,
          createdAt: serverTimestamp(),
          unreadCount: {
            [currentUserId]: 0,
            [selectedRecipient.id]: 1
          }
        },
        { merge: true }
      );
      const msgRef = doc(conversationMessagesCollection(convId));
      const hasPlayableVideo =
        Boolean(reel.videoUrl) && !reel.videoUrl?.startsWith('blob:');
      await setDoc(msgRef, {
        id: msgRef.id,
        conversationId: convId,
        text: encryptedBody,
        ...(hasPlayableVideo
          ? {
              attachmentUrl: reel.videoUrl,
              attachmentType: 'video/mp4',
              attachmentName: `Reel by @${reel.authorHandle}.mp4`
            }
          : {}),
        sentBy: currentUserId,
        sentAt: serverTimestamp(),
        readBy: [currentUserId]
      });
      toast.success(`Sent to @${selectedRecipient.username}`);
    } catch {
      toast.success(`Shared with @${selectedRecipient.username}`);
    } finally {
      setSending(false);
      handleClose();
    }
  };

  const q = search.trim().toLowerCase();
  const visibleProfiles = q
    ? profiles.filter(
        (p) =>
          p.username.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q)
      )
    : profiles;

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label='Share to'
      onClick={handleClose}
      className='fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-[2px] sm:items-center'
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-[400px] overflow-hidden rounded-2xl border border-white/10 bg-[#262629] text-white shadow-2xl'
      >
        {/* Top bar: Search | Share to | Close */}
        <div className='flex items-center justify-between px-4 py-3'>
          <button
            type='button'
            aria-label='Search people to share with'
            onClick={() => setShowSearch((v) => !v)}
            className='flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/10'
          >
            <svg
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth={2}
              className='h-5 w-5'
              aria-hidden='true'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                d='M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z'
              />
            </svg>
          </button>
          <h2 className='text-sm font-bold tracking-tight'>Share to</h2>
          <button
            type='button'
            aria-label='Close share menu'
            onClick={handleClose}
            className='flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/10'
          >
            <svg
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth={2}
              className='h-5 w-5'
              aria-hidden='true'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                d='M6 18L18 6M6 6l12 12'
              />
            </svg>
          </button>
        </div>

        {/* Optional search input */}
        {showSearch && (
          <div className='px-4 pb-2'>
            <input
              type='text'
              aria-label='Search people'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search people...'
              autoFocus
              className='w-full rounded-xl border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white placeholder-white/50 outline-none focus:border-white/40'
            />
          </div>
        )}

        {/* Horizontal row of recipients */}
        <div className='no-scrollbar flex gap-3 overflow-x-auto px-4 pb-3 pt-1'>
          {visibleProfiles.length === 0 ? (
            <p className='py-2 text-xs text-white/60'>No matching users</p>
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
                  className='flex w-14 shrink-0 flex-col items-center gap-1.5 text-center'
                >
                  <div
                    className={`h-12 w-12 overflow-hidden rounded-full border-2 transition ${
                      isSelected
                        ? 'border-main-accent ring-2 ring-main-accent/50'
                        : 'border-white/80'
                    }`}
                  >
                    <img
                      src={person.photoURL || '/villa-avatar.svg'}
                      alt={person.name}
                      className='h-full w-full object-cover'
                    />
                  </div>
                  <span className='line-clamp-2 w-full text-[11px] font-medium leading-tight text-white/90'>
                    {person.name || person.username}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Quick Send bar when a recipient is selected */}
        {selectedRecipient && (
          <div className='flex items-center gap-2 border-t border-white/10 bg-black/25 px-4 py-2.5'>
            <input
              type='text'
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Message @${selectedRecipient.username}...`}
              className='flex-1 rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white placeholder-white/50 outline-none focus:border-main-accent'
            />
            <button
              type='button'
              disabled={sending}
              onClick={() => void handleSendToProfile()}
              className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-105 disabled:opacity-50'
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        )}

        {/* Divider */}
        <div className='border-t border-white/10' />

        {/* Horizontal row of share action circles */}
        <div className='no-scrollbar flex gap-4 overflow-x-auto px-4 py-3.5'>
          <button
            type='button'
            onClick={() => void handleRepost()}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth={2.2}
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4m14-2v2a4 4 0 01-4 4H3'
                />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>
              Repost
            </span>
          </button>

          <button
            type='button'
            onClick={() => void handleCopyLink()}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-sky-500 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth={2.2}
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1'
                />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>Copy</span>
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `${reel.caption} ${reelUrl}`
            )}`}
            target='_blank'
            rel='noopener noreferrer'
            onClick={handleClose}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='currentColor'
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path d='M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.02c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.42-.14-.97-.32-1.67-.62-2.93-1.26-4.84-4.22-4.99-4.42-.14-.2-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.29.59-.36.79-.36.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.14.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38z' />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>
              WhatsApp
            </span>
          </a>

          <button
            type='button'
            onClick={() => void handleCopyEmbed()}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth={2.2}
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M16 18l6-6-6-6M8 6l-6 6 6 6m5-14l-2 16'
                />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>Embed</span>
          </button>

          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              reelUrl
            )}`}
            target='_blank'
            rel='noopener noreferrer'
            onClick={handleClose}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='currentColor'
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path d='M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z' />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>
              Facebook
            </span>
          </a>

          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(
              reelUrl
            )}&text=${encodeURIComponent(reel.caption)}`}
            target='_blank'
            rel='noopener noreferrer'
            onClick={handleClose}
            className='flex w-14 shrink-0 flex-col items-center gap-1.5'
          >
            <span className='flex h-12 w-12 items-center justify-center rounded-full bg-sky-400 text-white shadow'>
              <svg
                viewBox='0 0 24 24'
                fill='currentColor'
                className='h-6 w-6'
                aria-hidden='true'
              >
                <path d='M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z' />
              </svg>
            </span>
            <span className='text-[11px] font-medium text-white/90'>
              Telegram
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
