/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  getDocs,
  serverTimestamp,
  increment,
  Timestamp
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import {
  conversationsCollection,
  conversationMessagesCollection,
  usersCollection
} from '@lib/firebase/collections';
import { MainLayout } from '@components/layout/main-layout';
import { ProtectedLayout } from '@components/layout/common-layout';
import { SEO } from '@components/common/seo';
import { HeroIcon } from '@components/ui/hero-icon';
import { UserAvatar } from '@components/user/user-avatar';
import { EmojiPicker } from '@components/input/emoji-picker';
import type { ReactElement, ReactNode, KeyboardEvent, ChangeEvent } from 'react';
import type { Conversation } from '@lib/types/conversation';
import type { User } from '@lib/types/user';

type LocalMsg = {
  id: string;
  text: string;
  sentBy: string;
  createdAtLabel: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: string;
};

const DEMO_TS = Timestamp.fromMillis(1764691200000);

const SUGGESTED_MEMBERS: User[] = [
  {
    id: 'demo-leah',
    bio: 'Singer-songwriter — Salt and Gold.',
    name: 'Leah Carter',
    theme: 'light',
    accent: 'yellow',
    website: null,
    location: 'Cornwall & London',
    username: 'leahcarter',
    photoURL: '/villa-avatar.svg',
    verified: true,
    following: [],
    followers: ['demo-user-kayleigh', 'demo-sam'],
    createdAt: DEMO_TS,
    updatedAt: DEMO_TS,
    totalTweets: 12,
    totalPhotos: 2,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  },
  {
    id: 'demo-user-kayleigh',
    bio: 'Guitarist & founder of KM Records.',
    name: 'Kayleigh Merez',
    theme: 'light',
    accent: 'orange',
    website: 'https://kmrecords.uk',
    location: 'Penzance, Cornwall',
    username: 'kayleighmerez',
    photoURL: '/villa-avatar.svg',
    verified: true,
    following: [],
    followers: ['demo-leah', 'demo-sam'],
    createdAt: DEMO_TS,
    updatedAt: DEMO_TS,
    totalTweets: 18,
    totalPhotos: 4,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  },
  {
    id: 'demo-sam',
    bio: 'Drive presenter on KM Radio UK.',
    name: 'Sam Reid',
    theme: 'light',
    accent: 'yellow',
    website: 'https://kmradio.co.uk',
    location: 'Penzance, Cornwall',
    username: 'samreid',
    photoURL: '/villa-avatar.svg',
    verified: true,
    following: [],
    followers: ['demo-user-kayleigh'],
    createdAt: DEMO_TS,
    updatedAt: DEMO_TS,
    totalTweets: 9,
    totalPhotos: 1,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  }
];

export default function MessagesPage(): JSX.Element {
  const { user } = useAuth();
  const router = useRouter();
  const currentUser = user as User;

  const [folder, setFolder] = useState<'inbox' | 'requests'>('inbox');
  const [isComposingNew, setIsComposingNew] = useState(true);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(
    SUGGESTED_MEMBERS[0]
  );

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [userCache, setUserCache] = useState<Record<string, User>>(() => {
    const map: Record<string, User> = {};
    SUGGESTED_MEMBERS.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  });
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [firestoreMessages, setFirestoreMessages] = useState<LocalMsg[]>([]);
  const [localThreads, setLocalThreads] = useState<Record<string, LocalMsg[]>>(
    {}
  );

  const [draftText, setDraftText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    url: string;
    type: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load Firestore users for recipient search
  useEffect(() => {
    void getDocs(query(usersCollection))
      .then((snap) => {
        const fetched: Record<string, User> = {};
        snap.docs.forEach((d) => {
          const u = d.data();
          if (u.id !== currentUser?.id) fetched[u.id] = u;
        });
        setUserCache((prev) => ({ ...prev, ...fetched }));
      })
      .catch(() => undefined);
  }, [currentUser?.id]);

  // Subscribe to Firestore conversations
  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(
      conversationsCollection,
      where('participants', 'array-contains', currentUser.id),
      orderBy('lastMessageAt', 'desc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const convs = snap.docs.map((d) => d.data());
        setConversations(convs);
      },
      () => undefined
    );
    return unsub;
  }, [currentUser?.id]);

  // Subscribe to messages for active Firestore conversation
  useEffect(() => {
    if (!activeConvId) {
      setFirestoreMessages([]);
      return;
    }
    const q = query(
      conversationMessagesCollection(activeConvId),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs: LocalMsg[] = snap.docs.map((d) => {
          const m = d.data();
          return {
            id: m.id,
            text: m.text,
            sentBy: m.sentBy,
            createdAtLabel: 'Sent'
          };
        });
        setFirestoreMessages(msgs);
        setTimeout(
          () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }),
          50
        );
      },
      () => undefined
    );
    if (currentUser?.id) {
      void updateDoc(doc(conversationsCollection, activeConvId), {
        [`unreadCount.${currentUser.id}`]: 0
      }).catch(() => undefined);
    }
  }, [activeConvId, currentUser?.id]);

  const allPeople = useMemo(
    () =>
      Object.values(userCache).filter((u) => u.id !== currentUser?.id),
    [userCache, currentUser?.id]
  );

  const filteredPeople = useMemo(() => {
    const q = recipientQuery.trim().toLowerCase();
    if (!q) return allPeople;
    return allPeople.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q)
    );
  }, [allPeople, recipientQuery]);

  const activeThreadKey = activeConvId ?? selectedRecipient?.id ?? 'new';
  const activeMessages = activeConvId
    ? firestoreMessages
    : localThreads[activeThreadKey] ?? [];

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFile({
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type || 'application/octet-stream'
    });
    e.target.value = '';
  };

  const handleSend = async (): Promise<void> => {
    const text = draftText.trim();
    if (!text && !attachedFile) return;
    if (!selectedRecipient && !activeConvId) {
      toast.error('Select a recipient first');
      return;
    }

    const msgObj: LocalMsg = {
      id: `msg-${Date.now()}`,
      text: text || (attachedFile ? `Sent ${attachedFile.name}` : ''),
      sentBy: currentUser.id,
      createdAtLabel: 'Just now',
      attachmentName: attachedFile?.name,
      attachmentUrl: attachedFile?.url,
      attachmentType: attachedFile?.type
    };

    setDraftText('');
    setAttachedFile(null);

    if (activeConvId) {
      try {
        await addDoc(conversationMessagesCollection(activeConvId), {
          text: msgObj.text,
          sentBy: currentUser.id,
          createdAt: serverTimestamp(),
          readBy: [currentUser.id]
        } as never);
        const conv = conversations.find((c) => c.id === activeConvId);
        const otherId = conv?.participants.find((p) => p !== currentUser.id);
        await updateDoc(doc(conversationsCollection, activeConvId), {
          lastMessage: msgObj.text,
          lastMessageAt: serverTimestamp(),
          lastMessageBy: currentUser.id,
          ...(otherId ? { [`unreadCount.${otherId}`]: increment(1) } : {})
        });
        return;
      } catch {
        // fall back to local thread preview
      }
    }

    // Store in local thread & clear composing draft state
    setLocalThreads((prev) => ({
      ...prev,
      [activeThreadKey]: [...(prev[activeThreadKey] ?? []), msgObj]
    }));
    setTimeout(
      () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }),
      40
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const followingSet = new Set(currentUser?.following ?? []);
  const inboxConvs = conversations.filter((c) => {
    const otherId = c.participants.find((p) => p !== currentUser?.id);
    return !otherId || followingSet.has(otherId) || c.lastMessageBy === currentUser?.id;
  });
  const requestConvs = conversations.filter((c) => {
    const otherId = c.participants.find((p) => p !== currentUser?.id);
    return (
      otherId &&
      !followingSet.has(otherId) &&
      c.lastMessageBy !== currentUser?.id
    );
  });
  const visibleConvs = folder === 'inbox' ? inboxConvs : requestConvs;

  return (
    <>
      <SEO title='Messages / Villa Social' />
      <main className='hover-animation flex min-h-[calc(100vh-2rem)] w-full max-w-4xl flex-1 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border'>
        {/* ── Left Pane: Inbox / Requests & Drafts ── */}
        <aside className='flex w-full flex-col border-r border-light-border dark:border-dark-border md:w-80 md:shrink-0'>
          <div className='flex items-center justify-between px-4 py-3.5'>
            <div className='flex items-center gap-3'>
              <button
                type='button'
                onClick={() => void router.push('/home')}
                className='rounded-full p-1.5 hover:bg-main-background'
                title='Back to Home'
              >
                <HeroIcon className='h-4 w-4' iconName='ChevronLeftIcon' />
              </button>
              <h1 className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
                {isComposingNew ? 'New message' : 'Messages'}
              </h1>
            </div>
            <button
              type='button'
              title='New message'
              onClick={() => {
                setIsComposingNew(true);
                setActiveConvId(null);
                setSelectedRecipient(SUGGESTED_MEMBERS[0]);
              }}
              className='rounded-full p-1.5 text-light-primary hover:bg-main-background dark:text-dark-primary'
            >
              <HeroIcon className='h-5 w-5' iconName='PencilSquareIcon' />
            </button>
          </div>

          <div className='flex items-center gap-2 border-b border-light-border px-4 pb-3 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setFolder('inbox')}
              className={cn(
                'rounded-full border px-3.5 py-1 text-xs font-bold transition-colors',
                folder === 'inbox'
                  ? 'border-main-accent bg-main-accent text-white'
                  : 'border-light-border bg-main-background text-light-secondary hover:text-light-primary dark:border-dark-border'
              )}
            >
              Inbox
            </button>
            <button
              type='button'
              onClick={() => setFolder('requests')}
              className={cn(
                'rounded-full border px-3.5 py-1 text-xs font-bold transition-colors',
                folder === 'requests'
                  ? 'border-main-accent bg-main-accent text-white'
                  : 'border-light-border bg-main-background text-light-secondary hover:text-light-primary dark:border-dark-border'
              )}
            >
              Requests{requestConvs.length > 0 ? ` (${requestConvs.length})` : ''}
            </button>
          </div>

          <div className='flex-1 overflow-y-auto'>
            {isComposingNew && selectedRecipient && (
              <div className='flex items-center justify-between gap-2 bg-main-background/70 px-4 py-3'>
                <div className='flex min-w-0 items-center gap-3'>
                  <UserAvatar
                    src={selectedRecipient.photoURL}
                    alt={selectedRecipient.name}
                    username={selectedRecipient.username}
                    shape='square'
                    size={40}
                    noLink
                  />
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-bold text-light-primary dark:text-dark-primary'>
                      {selectedRecipient.username}
                    </p>
                    <p className='text-xs text-light-secondary dark:text-dark-secondary'>
                      New message
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => {
                    setSelectedRecipient(null);
                    setIsComposingNew(false);
                  }}
                  className='rounded-full p-1 text-light-secondary hover:text-light-primary'
                  title='Discard draft'
                >
                  <HeroIcon className='h-4 w-4' iconName='XMarkIcon' />
                </button>
              </div>
            )}

            {visibleConvs.map((conv) => {
              const otherId = conv.participants.find(
                (p) => p !== currentUser?.id
              );
              const other = otherId ? userCache[otherId] : undefined;
              const isSelected = activeConvId === conv.id;
              return (
                <button
                  key={conv.id}
                  type='button'
                  onClick={() => {
                    setActiveConvId(conv.id);
                    setSelectedRecipient(other ?? null);
                    setIsComposingNew(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-main-background/60',
                    isSelected && 'bg-main-accent/10'
                  )}
                >
                  <UserAvatar
                    src={other?.photoURL ?? '/villa-avatar.svg'}
                    alt={other?.name ?? 'Member'}
                    username={other?.username}
                    shape='square'
                    size={40}
                    noLink
                  />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-bold text-light-primary dark:text-dark-primary'>
                      {other?.username ?? 'Member'}
                    </p>
                    <p className='truncate text-xs text-light-secondary dark:text-dark-secondary'>
                      {conv.lastMessage ?? 'Start chatting'}
                    </p>
                  </div>
                </button>
              );
            })}

            {visibleConvs.length === 0 && !isComposingNew && (
              <div className='p-8 text-center text-xs text-light-secondary dark:text-dark-secondary'>
                {folder === 'inbox'
                  ? 'No conversations in Inbox yet.'
                  : 'No message requests right now.'}
              </div>
            )}
          </div>
        </aside>

        {/* ── Right Pane: To: Chip Bar, Profile Hero, Thread & Bottom Input ── */}
        <section className='hidden flex-1 flex-col md:flex'>
          {/* Top To: Bar */}
          <div className='relative flex items-center gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'>
            <span className='text-xs font-bold text-light-secondary dark:text-dark-secondary'>
              To:
            </span>
            <div className='flex flex-1 flex-wrap items-center gap-2 rounded-2xl bg-main-background px-3 py-1.5'>
              {selectedRecipient && (
                <span className='inline-flex items-center gap-1.5 rounded-full border border-light-border bg-main-sidebar-background px-2.5 py-0.5 text-xs font-bold shadow-xs dark:border-dark-border'>
                  <UserAvatar
                    src={selectedRecipient.photoURL}
                    alt={selectedRecipient.name}
                    size={18}
                    shape='square'
                    noLink
                  />
                  <span>{selectedRecipient.username}</span>
                  <button
                    type='button'
                    onClick={() => {
                      setSelectedRecipient(null);
                      setActiveConvId(null);
                    }}
                    className='ml-0.5 text-light-secondary hover:text-accent-red'
                    title='Remove recipient'
                  >
                    &times;
                  </button>
                </span>
              )}
              <input
                type='text'
                value={recipientQuery}
                onChange={(e) => setRecipientQuery(e.target.value)}
                placeholder={
                  selectedRecipient ? '' : 'Search people by @username...'
                }
                className='min-w-[140px] flex-1 bg-transparent text-xs outline-none placeholder:text-light-secondary'
              />
            </div>

            {(!selectedRecipient || recipientQuery.trim().length > 0) && (
              <div className='absolute left-4 right-4 top-full z-40 mt-1 max-h-56 overflow-y-auto rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-xl dark:border-dark-border'>
                {filteredPeople.map((person) => (
                  <button
                    key={person.id}
                    type='button'
                    onClick={() => {
                      setSelectedRecipient(person);
                      setRecipientQuery('');
                      const existing = conversations.find((c) =>
                        c.participants.includes(person.id)
                      );
                      setActiveConvId(existing?.id ?? null);
                      setIsComposingNew(!existing);
                    }}
                    className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-main-background'
                  >
                    <UserAvatar
                      src={person.photoURL}
                      alt={person.name}
                      size={28}
                      shape='square'
                      noLink
                    />
                    <div>
                      <p className='font-bold text-light-primary dark:text-dark-primary'>
                        {person.name}
                      </p>
                      <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                        @{person.username}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Center Thread + Profile Hero */}
          <div className='flex flex-1 flex-col justify-end overflow-y-auto p-5'>
            {selectedRecipient && (
              <div className='my-auto flex flex-col items-center py-6 text-center'>
                <UserAvatar
                  src={selectedRecipient.photoURL}
                  alt={selectedRecipient.name}
                  username={selectedRecipient.username}
                  shape='square'
                  size={68}
                />
                <h2 className='mt-3 text-base font-extrabold text-light-primary dark:text-dark-primary'>
                  {selectedRecipient.username}
                </h2>
                <p className='text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
                  {selectedRecipient.name}
                </p>
                <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                  {selectedRecipient.followers?.length ?? 0} followers
                </p>
                {selectedRecipient.bio && (
                  <p className='mt-1 max-w-xs text-xs text-light-secondary dark:text-dark-secondary'>
                    {selectedRecipient.bio}
                  </p>
                )}
                <Link href={`/user/${selectedRecipient.username}`}>
                  <a className='mt-3 rounded-xl border border-light-border bg-main-background px-4 py-1.5 text-xs font-bold text-light-primary transition-colors hover:border-main-accent/50 dark:border-dark-border dark:text-dark-primary'>
                    View profile
                  </a>
                </Link>
              </div>
            )}

            {activeMessages.length > 0 && (
              <div className='mt-4 flex flex-col gap-2.5'>
                {activeMessages.map((m) => {
                  const isMine = m.sentBy === currentUser?.id;
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        'flex flex-col gap-1',
                        isMine ? 'items-end' : 'items-start'
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-xs rounded-2xl px-3.5 py-2 text-sm',
                          isMine
                            ? 'bg-main-accent text-white'
                            : 'border border-light-border bg-main-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                        )}
                      >
                        <p>{m.text}</p>
                        {m.attachmentUrl && (
                          <div className='mt-1.5'>
                            {m.attachmentType?.startsWith('audio/') ? (
                              <audio
                                controls
                                src={m.attachmentUrl}
                                className='h-8 w-52'
                              />
                            ) : (
                              <a
                                href={m.attachmentUrl}
                                download={m.attachmentName}
                                className='underline text-xs'
                              >
                                {m.attachmentName}
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <span className='text-[10px] text-light-secondary dark:text-dark-secondary'>
                        {m.createdAtLabel}
                      </span>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Bottom Composer Bar */}
          <div className='relative border-t border-light-border p-3 dark:border-dark-border'>
            {attachedFile && (
              <div className='mb-2 inline-flex items-center gap-2 rounded-xl border border-light-border bg-main-background px-3 py-1 text-xs font-semibold'>
                <span>{attachedFile.name}</span>
                <button
                  type='button'
                  onClick={() => setAttachedFile(null)}
                  className='text-light-secondary hover:text-accent-red'
                >
                  &times;
                </button>
              </div>
            )}
            <div className='flex items-center gap-2'>
              <input
                ref={fileInputRef}
                type='file'
                accept='image/*,audio/*,.mp3,.wav,.pdf'
                className='hidden'
                onChange={handleFilePick}
              />
              <button
                type='button'
                title='Attach file or audio'
                onClick={() => fileInputRef.current?.click()}
                className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-light-border bg-main-background text-light-secondary hover:border-main-accent/50 hover:text-main-accent dark:border-dark-border'
              >
                <HeroIcon className='h-5 w-5' iconName='PlusIcon' />
              </button>

              <div className='relative flex flex-1 items-center gap-2 rounded-full border border-light-border bg-main-background px-3 py-1.5 dark:border-dark-border'>
                <button
                  type='button'
                  title='Emoji'
                  onClick={() => setShowEmoji((v) => !v)}
                  className='text-light-secondary hover:text-main-accent'
                >
                  <HeroIcon className='h-5 w-5' iconName='FaceSmileIcon' />
                </button>
                {showEmoji && (
                  <div className='absolute bottom-12 left-0 z-50'>
                    <EmojiPicker
                      onEmojiClick={(emoji) => {
                        setDraftText((prev) => prev + emoji);
                        setShowEmoji(false);
                      }}
                      onClose={() => setShowEmoji(false)}
                    />
                  </div>
                )}
                <input
                  type='text'
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder='Message...'
                  className='w-full bg-transparent text-sm outline-none placeholder:text-light-secondary'
                />
              </div>

              <button
                type='button'
                disabled={!draftText.trim() && !attachedFile}
                onClick={() => void handleSend()}
                title='Send message'
                className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-main-accent text-white transition-opacity disabled:opacity-40'
              >
                <HeroIcon className='h-4 w-4' iconName='PaperAirplaneIcon' />
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

MessagesPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
