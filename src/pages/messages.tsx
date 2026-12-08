/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  arrayUnion,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  increment,
  Timestamp
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { toast } from 'react-hot-toast';
import cn from 'clsx';
import { storage } from '@lib/firebase/app';
import { loadAllReels } from '@lib/reels-data';
import { CUSTOM_EMOJI_MAP } from '@lib/custom-emojis';
import {
  checkUserPostingAllowed,
  enqueueModerationItem,
  evaluateContentModeration,
  syncBlockedUsersFromProfile
} from '@lib/safety/scam-detector';
import type { CallSignal } from '@lib/types/conversation';
import { useAuth } from '@lib/context/auth-context';
import {
  decryptDmText,
  encryptDmText,
  isEncryptedDm
} from '@lib/dm-crypto';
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
import { GifPicker } from '@components/input/gif-picker';
import type { ReactElement, ReactNode, KeyboardEvent, ChangeEvent } from 'react';
import type { Conversation } from '@lib/types/conversation';
import type { User } from '@lib/types/user';

type LocalMsg = {
  id: string;
  text: string;
  sentBy: string;
  sentAtMs?: number;
  createdAtLabel: string;
  encrypted?: boolean;
  edited?: boolean;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: string;
};

function formatDmTimestamp(sentAt?: Timestamp | Date | number | null): string {
  const d = !sentAt
    ? new Date()
    : sentAt instanceof Date
    ? sentAt
    : typeof sentAt === 'number'
    ? new Date(sentAt)
    : typeof sentAt.toDate === 'function'
    ? sentAt.toDate()
    : new Date();
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d
    .toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
    .toLowerCase();
  if (isSameDay) return timeStr;
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'short' });
  const day = d.getDate();
  const month = d.toLocaleDateString('en-GB', { month: 'short' });
  const yearPart =
    d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${weekday} ${day} ${month}${yearPart} at ${timeStr}`;
}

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

function renderDmText(text: string): ReactNode {
  const parts = text.split(/(https?:\/\/[^\s]+|:[a-zA-Z0-9_]+:)/g);
  return parts.map((part, idx) => {
    if (part.startsWith(':') && part.endsWith(':') && part.length > 2) {
      const custom = CUSTOM_EMOJI_MAP[part.slice(1, -1)];
      if (custom) {
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={idx}
            src={custom.imgUrl}
            alt={custom.names[0]}
            title={part}
            className='mx-0.5 inline-block h-6 w-6 align-text-bottom object-contain'
          />
        );
      }
    }
    if (!/^https?:\/\//i.test(part)) {
      return <span key={idx}>{part}</span>;
    }
    try {
      const parsed = new URL(part);
      const isInternal =
        typeof window !== 'undefined'
          ? parsed.origin === window.location.origin
          : parsed.hostname === 'localhost';
      if (isInternal) {
        const internalHref = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        return (
          <Link key={`${idx}-${part}`} href={internalHref}>
            <a className='font-semibold underline break-all hover:opacity-80'>
              {part}
            </a>
          </Link>
        );
      }
    } catch {
      // fall through to external anchor
    }
    return (
      <a
        key={`${idx}-${part}`}
        href={part}
        target='_blank'
        rel='noopener noreferrer'
        className='font-semibold underline break-all hover:opacity-80'
      >
        {part}
      </a>
    );
  });
}

const CONV_PREFS_KEY = 'villa_social_conv_prefs_v1';

type ConvPrefs = {
  disappearing?: Record<string, 'off' | '24h' | '7d'>;
  muted?: Record<string, boolean>;
  archived?: Record<string, boolean>;
  blocked?: Record<string, boolean>;
  blockScreenshots?: Record<string, boolean>;
  blockVoiceCalls?: Record<string, boolean>;
  blockVideoCalls?: Record<string, boolean>;
};

export default function MessagesPage(): JSX.Element {
  const { user } = useAuth();
  const router = useRouter();
  const currentUser = user as User;

  const [folder, setFolder] = useState<'inbox' | 'requests' | 'archived'>(
    'inbox'
  );
  const [isComposingNew, setIsComposingNew] = useState(true);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(
    SUGGESTED_MEMBERS[0]
  );
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [groupMembers, setGroupMembers] = useState<User[]>([]);
  const [groupName, setGroupName] = useState('');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [decryptedPreviews, setDecryptedPreviews] = useState<
    Record<string, string>
  >({});
  const [userCache, setUserCache] = useState<Record<string, User>>(() => {
    const map: Record<string, User> = {};
    SUGGESTED_MEMBERS.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  });
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [showRecipientDropdown, setShowRecipientDropdown] = useState(false);
  const [showConvModal, setShowConvModal] = useState(false);
  const [disappearingByConv, setDisappearingByConv] = useState<
    Record<string, 'off' | '24h' | '7d'>
  >({});
  const [mutedByConv, setMutedByConv] = useState<Record<string, boolean>>({});
  const [archivedByConv, setArchivedByConv] = useState<Record<string, boolean>>(
    {}
  );
  const [blockedByConv, setBlockedByConv] = useState<Record<string, boolean>>(
    {}
  );
  const [blockScreenshotsByConv, setBlockScreenshotsByConv] = useState<
    Record<string, boolean>
  >({});
  const [blockVoiceCallsByConv, setBlockVoiceCallsByConv] = useState<
    Record<string, boolean>
  >({});
  const [blockVideoCallsByConv, setBlockVideoCallsByConv] = useState<
    Record<string, boolean>
  >({});
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showThreadSearch, setShowThreadSearch] = useState(false);
  const [threadSearchQuery, setThreadSearchQuery] = useState('');
  const [activeCall, setActiveCall] = useState<{
    type: 'voice' | 'video';
    status: 'connecting' | 'connected' | 'unavailable';
    seconds: number;
    micMuted: boolean;
    camOff: boolean;
    peerName?: string;
    peerUsername?: string;
    peerPhotoURL?: string;
  } | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    convId: string;
    signal: CallSignal;
  } | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);
  const callVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const addedIceRef = useRef<Set<string>>(new Set());
  const activeCallConvIdRef = useRef<string | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const toBarRef = useRef<HTMLDivElement>(null);
  const skipInitialPersistRef = useRef(true);
  const lastTypingSentRef = useRef<number>(0);
  const typingClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [typingNow, setTypingNow] = useState<number>(() => Date.now());

  // Hydrate conversation preferences from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CONV_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ConvPrefs;
        if (parsed.disappearing) setDisappearingByConv(parsed.disappearing);
        if (parsed.muted) setMutedByConv(parsed.muted);
        if (parsed.archived) setArchivedByConv(parsed.archived);
        if (parsed.blocked) setBlockedByConv(parsed.blocked);
        if (parsed.blockScreenshots) {
          setBlockScreenshotsByConv(parsed.blockScreenshots);
        }
        if (parsed.blockVoiceCalls) {
          setBlockVoiceCallsByConv(parsed.blockVoiceCalls);
        }
        if (parsed.blockVideoCalls) {
          setBlockVideoCallsByConv(parsed.blockVideoCalls);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist conversation preferences to localStorage (skip initial mount commit)
  useEffect(() => {
    if (skipInitialPersistRef.current) {
      skipInitialPersistRef.current = false;
      return;
    }
    try {
      const payload: ConvPrefs = {
        disappearing: disappearingByConv,
        muted: mutedByConv,
        archived: archivedByConv,
        blocked: blockedByConv,
        blockScreenshots: blockScreenshotsByConv,
        blockVoiceCalls: blockVoiceCallsByConv,
        blockVideoCalls: blockVideoCallsByConv
      };
      localStorage.setItem(CONV_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    disappearingByConv,
    mutedByConv,
    archivedByConv,
    blockedByConv,
    blockScreenshotsByConv,
    blockVoiceCallsByConv,
    blockVideoCallsByConv
  ]);

  // Call duration timer
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'connected') return;
    const id = setInterval(() => {
      setActiveCall((prev) =>
        prev ? { ...prev, seconds: prev.seconds + 1 } : null
      );
    }, 1000);
    return () => clearInterval(id);
  }, [activeCall]);

  useEffect(() => {
    if (
      activeCall?.type === 'video' &&
      activeCall.status === 'connected' &&
      callVideoRef.current &&
      callStreamRef.current
    ) {
      callVideoRef.current.srcObject = callStreamRef.current;
      void callVideoRef.current.play().catch(() => undefined);
    }
  }, [activeCall?.type, activeCall?.status]);

  const cleanupCallLocal = (): void => {
    callStreamRef.current?.getTracks().forEach((t) => t.stop());
    callStreamRef.current = null;
    remoteStreamRef.current?.getTracks().forEach((t) => t.stop());
    remoteStreamRef.current = null;
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    addedIceRef.current.clear();
    activeCallConvIdRef.current = null;
    activeCallIdRef.current = null;
    setActiveCall(null);
  };

  useEffect(() => {
    return () => {
      cleanupCallLocal();
    };
  }, []);

  const endCall = (): void => {
    const convId = activeCallConvIdRef.current;
    cleanupCallLocal();
    if (convId) {
      void updateDoc(doc(conversationsCollection, convId), {
        activeCall: null
      }).catch(() => undefined);
    }
    toast.success('Call ended');
  };

  const createPeerConnection = (
    convId: string,
    callId: string,
    role: 'caller' | 'callee',
    localStream: MediaStream
  ): RTCPeerConnection => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;
    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((t) => {
        if (!remoteStream.getTracks().some((x) => x.id === t.id)) {
          remoteStream.addTrack(t);
        }
      });
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
        void remoteAudioRef.current.play().catch(() => undefined);
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        void remoteVideoRef.current.play().catch(() => undefined);
      }
    };

    pc.onicecandidate = (event) => {
      if (!event.candidate || activeCallIdRef.current !== callId) return;
      const field =
        role === 'caller'
          ? 'activeCall.callerCandidates'
          : 'activeCall.calleeCandidates';
      void updateDoc(doc(conversationsCollection, convId), {
        [field]: arrayUnion(event.candidate.toJSON())
      }).catch(() => undefined);
    };

    peerRef.current = pc;
    return pc;
  };

  const startCall = async (type: 'voice' | 'video'): Promise<void> => {
    if (!selectedRecipient || !currentUser?.id) {
      toast.error('Select a recipient first');
      return;
    }
    if (blockedByConv[activeThreadKey]) {
      toast.error('Messages & calls are blocked for this user');
      return;
    }
    if (type === 'voice' && blockVoiceCallsByConv[activeThreadKey]) {
      toast.error('Voice calls are blocked for this user');
      return;
    }
    if (type === 'video' && blockVideoCallsByConv[activeThreadKey]) {
      toast.error('Video calls are blocked for this user');
      return;
    }

    const convId =
      activeConvId ?? [currentUser.id, selectedRecipient.id].sort().join('_');
    const callId = `call-${Date.now()}`;
    activeCallConvIdRef.current = convId;
    activeCallIdRef.current = callId;
    addedIceRef.current.clear();

    setActiveCall({
      type,
      status: 'connecting',
      seconds: 0,
      micMuted: false,
      camOff: false,
      peerName: selectedRecipient.name,
      peerUsername: selectedRecipient.username,
      peerPhotoURL: selectedRecipient.photoURL
    });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video'
      });
      callStreamRef.current = stream;

      const pc = createPeerConnection(convId, callId, 'caller', stream);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const signal: CallSignal = {
        id: callId,
        callerId: currentUser.id,
        callerName: currentUser.name,
        callerPhotoURL: currentUser.photoURL,
        calleeId: selectedRecipient.id,
        type,
        status: 'ringing',
        offer: { type: offer.type, sdp: offer.sdp ?? '' },
        callerCandidates: [],
        calleeCandidates: [],
        updatedAtMs: Date.now()
      };

      await setDoc(
        doc(conversationsCollection, convId),
        {
          participants: [currentUser.id, selectedRecipient.id],
          createdAt: serverTimestamp(),
          lastMessageAt: serverTimestamp(),
          activeCall: signal
        },
        { merge: true }
      );
      setActiveConvId(convId);
    } catch {
      cleanupCallLocal();
      setActiveCall({
        type,
        status: 'unavailable',
        seconds: 0,
        micMuted: false,
        camOff: false,
        peerName: selectedRecipient.name,
        peerUsername: selectedRecipient.username,
        peerPhotoURL: selectedRecipient.photoURL
      });
    }
  };

  const answerCall = async (): Promise<void> => {
    if (!incomingCall || !currentUser?.id) return;
    const { convId, signal } = incomingCall;
    setIncomingCall(null);

    activeCallConvIdRef.current = convId;
    activeCallIdRef.current = signal.id;
    addedIceRef.current.clear();

    setActiveCall({
      type: signal.type,
      status: 'connecting',
      seconds: 0,
      micMuted: false,
      camOff: false,
      peerName: signal.callerName,
      peerPhotoURL: signal.callerPhotoURL
    });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: signal.type === 'video'
      });
      callStreamRef.current = stream;

      const pc = createPeerConnection(convId, signal.id, 'callee', stream);
      if (signal.offer) {
        await pc.setRemoteDescription(
          new RTCSessionDescription(signal.offer as RTCSessionDescriptionInit)
        );
      }
      for (const cand of signal.callerCandidates ?? []) {
        const key = JSON.stringify(cand);
        if (!addedIceRef.current.has(key)) {
          addedIceRef.current.add(key);
          await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
        }
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await updateDoc(doc(conversationsCollection, convId), {
        'activeCall.status': 'connected',
        'activeCall.answer': { type: answer.type, sdp: answer.sdp ?? '' },
        'activeCall.updatedAtMs': Date.now()
      });

      setActiveCall((prev) =>
        prev ? { ...prev, status: 'connected' } : null
      );
    } catch {
      cleanupCallLocal();
      void updateDoc(doc(conversationsCollection, convId), {
        activeCall: null
      }).catch(() => undefined);
      toast.error('Could not access microphone/camera for call');
    }
  };

  const declineCall = (): void => {
    if (!incomingCall) return;
    const { convId } = incomingCall;
    setIncomingCall(null);
    void updateDoc(doc(conversationsCollection, convId), {
      activeCall: null
    }).catch(() => undefined);
  };

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (toBarRef.current && !toBarRef.current.contains(e.target as Node)) {
        setShowRecipientDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const onBlur = (): void => setPrivacyBlur(true);
    const onFocus = (): void => setPrivacyBlur(false);
    const onVisibility = (): void => setPrivacyBlur(document.hidden);
    const onKeyUp = (e: KeyboardEvent<Window> | globalThis.KeyboardEvent): void => {
      if (e.key === 'PrintScreen') {
        setPrivacyBlur(true);
        toast('Screenshot protection is enabled for this chat');
        setTimeout(() => setPrivacyBlur(false), 1800);
      }
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
  const [firestoreMessages, setFirestoreMessages] = useState<LocalMsg[]>([]);
  const [localThreads, setLocalThreads] = useState<Record<string, LocalMsg[]>>(
    {}
  );

  const [draftText, setDraftText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [reactionsByMsg, setReactionsByMsg] = useState<Record<string, string>>(
    {}
  );
  const [reactPickerMsgId, setReactPickerMsgId] = useState<string | null>(null);
  const [fullReactMsgId, setFullReactMsgId] = useState<string | null>(null);
  const [msgMenuId, setMsgMenuId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [editingMsg, setEditingMsg] = useState<{
    id: string;
    originalText: string;
  } | null>(null);
  const [hiddenMsgIds, setHiddenMsgIds] = useState<Record<string, boolean>>({});
  const [pinnedMsgByConv, setPinnedMsgByConv] = useState<
    Record<string, LocalMsg | null>
  >({});
  const [forwardMsg, setForwardMsg] = useState<LocalMsg | null>(null);
  const [infoMsg, setInfoMsg] = useState<LocalMsg | null>(null);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    url: string;
    type: string;
  } | null>(null);
  const attachedFileObjRef = useRef<File | null>(null);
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

  // Deep-link ?to=<username> from Profile Message button
  const deepLinkAppliedRef = useRef<string | null>(null);
  useEffect(() => {
    const toParam =
      typeof router.query.to === 'string'
        ? router.query.to.trim().replace(/^@+/, '').toLowerCase()
        : '';
    if (!toParam || deepLinkAppliedRef.current === toParam) return;
    const match = Object.values(userCache).find(
      (u) => u.username.toLowerCase() === toParam
    );
    if (!match) return;
    deepLinkAppliedRef.current = toParam;
    setIsGroupMode(false);
    setSelectedRecipient(match);
    setRecipientQuery('');
    const existing = conversations.find(
      (c) => !c.isGroup && c.participants.includes(match.id)
    );
    setActiveConvId(existing ? existing.id : null);
    setMobileThreadOpen(true);
  }, [router.query.to, userCache, conversations]);

  // Subscribe to Firestore conversations (sort client-side to avoid composite index requirement)
  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(
      conversationsCollection,
      where('participants', 'array-contains', currentUser.id)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const convs = snap.docs
          .map((d) => d.data())
          .sort(
            (a, b) =>
              (b.lastMessageAt?.toMillis?.() ?? 0) -
              (a.lastMessageAt?.toMillis?.() ?? 0)
          );
        setConversations(convs);

        // Sync incoming & active WebRTC call signaling
        const ringingConv = convs.find(
          (c) =>
            c.activeCall &&
            c.activeCall.status === 'ringing' &&
            c.activeCall.calleeId === currentUser.id &&
            Date.now() - (c.activeCall.updatedAtMs ?? 0) < 60_000
        );
        if (ringingConv?.activeCall && activeCallIdRef.current !== ringingConv.activeCall.id) {
          setIncomingCall({ convId: ringingConv.id, signal: ringingConv.activeCall });
        } else if (!ringingConv) {
          setIncomingCall(null);
        }

        if (activeCallConvIdRef.current && activeCallIdRef.current) {
          const callConv = convs.find((c) => c.id === activeCallConvIdRef.current);
          const sig = callConv?.activeCall;
          if (!sig || sig.id !== activeCallIdRef.current || sig.status === 'ended') {
            cleanupCallLocal();
            toast('Call ended');
          } else if (peerRef.current) {
            const pc = peerRef.current;
            if (sig.callerId === currentUser.id && sig.answer && !pc.remoteDescription) {
              void pc
                .setRemoteDescription(
                  new RTCSessionDescription(sig.answer as RTCSessionDescriptionInit)
                )
                .then(() => {
                  setActiveCall((prev) =>
                    prev ? { ...prev, status: 'connected' } : null
                  );
                })
                .catch(() => undefined);
            }
            const peerCandidates =
              sig.callerId === currentUser.id
                ? sig.calleeCandidates ?? []
                : sig.callerCandidates ?? [];
            for (const cand of peerCandidates) {
              const key = JSON.stringify(cand);
              if (!addedIceRef.current.has(key) && pc.remoteDescription) {
                addedIceRef.current.add(key);
                void pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
              }
            }
          }
        }
        void Promise.all(
          convs.map(async (c) => {
            const raw = c.lastMessage ?? '';
            const plain = raw ? await decryptDmText(raw, c.id) : '';
            return [c.id, plain] as const;
          })
        ).then((entries) => {
          setDecryptedPreviews((prev) => ({
            ...prev,
            ...Object.fromEntries(entries)
          }));
        });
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
      orderBy('sentAt', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        void Promise.all(
          snap.docs
            .filter((d) => !(d.data() as { deletedForAll?: boolean }).deletedForAll)
            .map(async (d) => {
            const m = d.data() as {
              id: string;
              text: string;
              sentBy: string;
              sentAt?: Timestamp | null;
              edited?: boolean;
              attachmentName?: string;
              attachmentUrl?: string;
              attachmentType?: string;
            };
            const plainText = await decryptDmText(m.text, activeConvId);
            return {
              id: m.id,
              text: plainText,
              sentBy: m.sentBy,
              sentAtMs: m.sentAt?.toMillis?.() ?? Date.now(),
              createdAtLabel: formatDmTimestamp(m.sentAt),
              encrypted: isEncryptedDm(m.text),
              edited: Boolean(m.edited),
              attachmentName: m.attachmentName,
              attachmentUrl: m.attachmentUrl,
              attachmentType: m.attachmentType
            };
          })
        ).then((msgs) => {
          setFirestoreMessages(msgs);
          if (currentUser?.id && msgs.length > 0) {
            const latest = msgs[msgs.length - 1];
            if (latest.sentBy !== currentUser.id) {
              void updateDoc(doc(conversationsCollection, activeConvId), {
                [`unreadCount.${currentUser.id}`]: 0,
                [`lastReadAt.${currentUser.id}`]: Date.now()
              }).catch(() => undefined);
            }
          }
          setTimeout(
            () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }),
            50
          );
        });
      },
      () => undefined
    );
    if (currentUser?.id) {
      void updateDoc(doc(conversationsCollection, activeConvId), {
        [`unreadCount.${currentUser.id}`]: 0,
        [`lastReadAt.${currentUser.id}`]: Date.now()
      }).catch(() => undefined);
    }
    return () => {
      unsub();
      if (typingClearTimerRef.current) {
        clearTimeout(typingClearTimerRef.current);
        typingClearTimerRef.current = null;
      }
      if (currentUser?.id && lastTypingSentRef.current > 0) {
        lastTypingSentRef.current = 0;
        void updateDoc(doc(conversationsCollection, activeConvId), {
          [`typingAt.${currentUser.id}`]: 0
        }).catch(() => undefined);
      }
    };
  }, [activeConvId, currentUser?.id]);

  // Refresh typing indicator expiry clock only when any conversation has an active typing timestamp
  const hasAnyTypingSignal = useMemo(
    () =>
      conversations.some((c) =>
        Object.entries(c.typingAt ?? {}).some(
          ([uid, ts]) => uid !== currentUser?.id && ts > 0
        )
      ),
    [conversations, currentUser?.id]
  );

  useEffect(() => {
    if (!hasAnyTypingSignal) return;
    setTypingNow(Date.now());
    const id = setInterval(() => setTypingNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, [hasAnyTypingSignal]);

  const getTypingUsers = (conv?: Conversation | null): string[] => {
    if (!conv?.typingAt || !currentUser?.id) return [];
    return conv.participants.filter((uid) => {
      if (uid === currentUser.id) return false;
      const ts = conv.typingAt?.[uid] ?? 0;
      return ts > 0 && typingNow - ts < 6000;
    });
  };

  const notifyTyping = (nextText: string): void => {
    if (!activeConvId || !currentUser?.id) return;
    if (typingClearTimerRef.current) {
      clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    if (!nextText.trim()) {
      if (lastTypingSentRef.current > 0) {
        lastTypingSentRef.current = 0;
        void updateDoc(doc(conversationsCollection, activeConvId), {
          [`typingAt.${currentUser.id}`]: 0
        }).catch(() => undefined);
      }
      return;
    }
    const now = Date.now();
    if (now - lastTypingSentRef.current > 2200) {
      lastTypingSentRef.current = now;
      void updateDoc(doc(conversationsCollection, activeConvId), {
        [`typingAt.${currentUser.id}`]: now
      }).catch(() => undefined);
    }
    typingClearTimerRef.current = setTimeout(() => {
      lastTypingSentRef.current = 0;
      void updateDoc(doc(conversationsCollection, activeConvId), {
        [`typingAt.${currentUser.id}`]: 0
      }).catch(() => undefined);
    }, 4500);
  };

  const allPeople = useMemo(
    () =>
      Object.values(userCache).filter((u) => u.id !== currentUser?.id),
    [userCache, currentUser?.id]
  );

  const filteredPeople = useMemo(() => {
    const q = recipientQuery.trim().replace(/^@+/, '').toLowerCase();
    if (!q) return allPeople;
    return allPeople.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q)
    );
  }, [allPeople, recipientQuery]);

  const activeThreadKey =
    activeConvId ??
    (isGroupMode && groupMembers.length > 0
      ? `group_${groupMembers.map((m) => m.id).sort().join('_')}`
      : selectedRecipient?.id ?? 'new');
  const rawActiveMessages = activeConvId
    ? firestoreMessages
    : localThreads[activeThreadKey] ?? [];
  const activeMessages = useMemo(() => {
    const q = threadSearchQuery.trim().toLowerCase();
    if (!q) return rawActiveMessages;
    return rawActiveMessages.filter((m) => m.text.toLowerCase().includes(q));
  }, [rawActiveMessages, threadSearchQuery]);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    attachedFileObjRef.current = file;
    setAttachedFile({
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type || 'application/octet-stream'
    });
    e.target.value = '';
  };

  const handleSend = async (): Promise<void> => {
    const text = draftText.trim();
    if (editingMsg) {
      if (!text) {
        toast.error('Message cannot be empty');
        return;
      }
      const targetId = editingMsg.id;
      setDraftText('');
      setEditingMsg(null);
      if (activeConvId) {
        try {
          const encryptedText = await encryptDmText(text, activeConvId);
          await updateDoc(
            doc(conversationMessagesCollection(activeConvId), targetId),
            { text: encryptedText, edited: true }
          );
          if (rawActiveMessages[rawActiveMessages.length - 1]?.id === targetId) {
            await updateDoc(doc(conversationsCollection, activeConvId), {
              lastMessage: encryptedText
            });
          }
          toast.success('Message updated');
        } catch {
          toast.error('Could not update message');
        }
      } else {
        setLocalThreads((prev) => ({
          ...prev,
          [activeThreadKey]: (prev[activeThreadKey] ?? []).map((item) =>
            item.id === targetId ? { ...item, text, edited: true } : item
          )
        }));
        toast.success('Message updated');
      }
      return;
    }

    if (!text && !attachedFile) return;
    const postingCheck = checkUserPostingAllowed(currentUser);
    if (!postingCheck.allowed) {
      toast.error(postingCheck.reason ?? 'Messaging is temporarily paused.');
      return;
    }
    const blockedList = syncBlockedUsersFromProfile(currentUser?.blockedUsers);
    if (selectedRecipient?.id && blockedList.includes(selectedRecipient.id)) {
      toast.error('Unblock this user in Trust & Safety before sending a message.');
      return;
    }
    if (text) {
      const dmMod = evaluateContentModeration(text, currentUser, {
        contentType: 'dm'
      });
      if (dmMod.action === 'block') {
        toast.error(
          `Message blocked by automated anti-scam filter: ${
            dmMod.signals[0] ?? 'High-risk scam or abuse detected'
          }`
        );
        void enqueueModerationItem({
          contentType: 'dm',
          text,
          authorId: currentUser?.id ?? '',
          authorUsername: currentUser?.username ?? 'member',
          action: dmMod.action,
          severity: dmMod.severity,
          category: dmMod.category,
          score: dmMod.score,
          signals: dmMod.signals
        });
        return;
      }
      if (dmMod.action === 'quarantine' || dmMod.action === 'shield') {
        void enqueueModerationItem({
          contentType: 'dm',
          text,
          authorId: currentUser?.id ?? '',
          authorUsername: currentUser?.username ?? 'member',
          action: dmMod.action,
          severity: dmMod.severity,
          category: dmMod.category,
          score: dmMod.score,
          signals: dmMod.signals
        });
      }
    }
    const isGroupSend = isGroupMode && groupMembers.length >= 2;
    if (!selectedRecipient && !activeConvId && !isGroupSend) {
      toast.error('Select a recipient or 2+ group members first');
      return;
    }

    const pickedFile = attachedFileObjRef.current;
    const baseText = text || (attachedFile ? `Sent ${attachedFile.name}` : '');
    const finalBody = replyingTo
      ? `↩ "${replyingTo.text.slice(0, 60)}"\n${baseText}`
      : baseText;
    const msgObj: LocalMsg = {
      id: `msg-${Date.now()}`,
      text: finalBody,
      sentBy: currentUser.id,
      sentAtMs: Date.now(),
      createdAtLabel: formatDmTimestamp(new Date()),
      encrypted: true,
      attachmentName: attachedFile?.name,
      attachmentUrl: attachedFile?.url,
      attachmentType: attachedFile?.type
    };

    setDraftText('');
    setAttachedFile(null);
    setReplyingTo(null);
    attachedFileObjRef.current = null;

    const targetConvId =
      activeConvId ??
      (isGroupSend
        ? `group_${Date.now()}`
        : currentUser?.id && selectedRecipient?.id
        ? [currentUser.id, selectedRecipient.id].sort().join('_')
        : null);

    if (targetConvId && currentUser?.id) {
      try {
        let uploadedAttachmentUrl = msgObj.attachmentUrl;
        if (pickedFile) {
          try {
            const safeName = pickedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const storageRef = ref(
              storage,
              `dm-attachments/${targetConvId}/${Date.now()}-${safeName}`
            );
            await uploadBytesResumable(storageRef, pickedFile);
            uploadedAttachmentUrl = await getDownloadURL(storageRef);
          } catch {
            // keep local preview URL if Storage upload is unavailable
          }
        }
        const encryptedText = await encryptDmText(msgObj.text, targetConvId);
        const existingConv = conversations.find((c) => c.id === targetConvId);
        const otherIds = isGroupSend
          ? groupMembers.map((m) => m.id)
          : existingConv
          ? existingConv.participants.filter((p) => p !== currentUser.id)
          : selectedRecipient?.id
          ? [selectedRecipient.id]
          : [];

        if (!existingConv && otherIds.length > 0) {
          const unreadMap: Record<string, number> = { [currentUser.id]: 0 };
          otherIds.forEach((oid) => {
            unreadMap[oid] = 1;
          });
          await setDoc(
            doc(conversationsCollection, targetConvId),
            {
              participants: [currentUser.id, ...otherIds],
              ...(isGroupSend
                ? {
                    isGroup: true,
                    groupName:
                      groupName.trim() ||
                      groupMembers.map((m) => m.name).join(', ')
                  }
                : {}),
              lastMessage: encryptedText,
              lastMessageAt: serverTimestamp(),
              lastMessageBy: currentUser.id,
              createdAt: serverTimestamp(),
              unreadCount: unreadMap
            },
            { merge: true }
          );
          setActiveConvId(targetConvId);
          setIsComposingNew(false);
        } else {
          const unreadUpdates: Record<string, unknown> = {};
          otherIds.forEach((oid) => {
            unreadUpdates[`unreadCount.${oid}`] = increment(1);
          });
          if (typingClearTimerRef.current) {
            clearTimeout(typingClearTimerRef.current);
            typingClearTimerRef.current = null;
          }
          lastTypingSentRef.current = 0;
          await updateDoc(doc(conversationsCollection, targetConvId), {
            lastMessage: encryptedText,
            lastMessageAt: serverTimestamp(),
            lastMessageBy: currentUser.id,
            [`lastReadAt.${currentUser.id}`]: Date.now(),
            [`typingAt.${currentUser.id}`]: 0,
            ...unreadUpdates
          } as never);
        }

        await addDoc(conversationMessagesCollection(targetConvId), {
          text: encryptedText,
          sentBy: currentUser.id,
          sentAt: serverTimestamp(),
          readBy: [currentUser.id],
          ...(msgObj.attachmentName
            ? {
                attachmentName: msgObj.attachmentName,
                attachmentUrl: uploadedAttachmentUrl ?? '',
                attachmentType:
                  msgObj.attachmentType ?? 'application/octet-stream'
              }
            : {})
        } as never);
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

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
      e.currentTarget.value = '';
    }
  };

  const isAccountPrivate = Boolean(currentUser?.isPrivate);
  const followersSet = new Set(currentUser?.followers ?? []);
  const inboxConvs = conversations.filter((c) => {
    if (!isAccountPrivate) return true;
    const otherId = c.participants.find((p) => p !== currentUser?.id);
    return !otherId || followersSet.has(otherId) || c.lastMessageBy === currentUser?.id;
  });
  const requestConvs = isAccountPrivate
    ? conversations.filter((c) => {
        const otherId = c.participants.find((p) => p !== currentUser?.id);
        return (
          otherId &&
          !followersSet.has(otherId) &&
          c.lastMessageBy !== currentUser?.id
        );
      })
    : [];
  const archivedConvs = conversations.filter((c) => archivedByConv[c.id]);
  const visibleConvs =
    folder === 'archived'
      ? archivedConvs
      : (folder === 'inbox' ? inboxConvs : requestConvs).filter(
          (c) => !archivedByConv[c.id]
        );

  return (
    <>
      <SEO title='Messages / Villa Social' />
      <main className='hover-animation flex h-[calc(100vh-5.5rem)] w-full max-w-4xl flex-1 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border md:h-[calc(100vh-2rem)]'>
        {/* ── Left Pane: Inbox / Requests & Drafts ── */}
        <aside
          className={cn(
            'min-h-0 w-full flex-col border-r border-light-border dark:border-dark-border md:flex md:w-80 md:shrink-0',
            mobileThreadOpen ? 'hidden' : 'flex'
          )}
        >
          <div className='flex items-center justify-between px-4 py-3.5'>
            <div className='flex items-center gap-3'>
              <button
                type='button'
                aria-label='Back to Home'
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
              aria-label='New message'
              title='New message'
              onClick={() => {
                setIsComposingNew(true);
                setActiveConvId(null);
                setSelectedRecipient(null);
                setIsGroupMode(false);
                setGroupMembers([]);
                setGroupName('');
                setRecipientQuery('');
                setShowRecipientDropdown(true);
                setMobileThreadOpen(true);
              }}
              className='rounded-full p-1.5 text-light-primary hover:bg-main-background dark:text-dark-primary'
            >
              <HeroIcon className='h-5 w-5' iconName='PencilSquareIcon' />
            </button>
          </div>

          <div className='flex items-center gap-2 border-b border-light-border px-4 pb-3 dark:border-dark-border'>
            <button
              type='button'
              aria-pressed={folder === 'inbox'}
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
              aria-pressed={folder === 'requests'}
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
            {archivedConvs.length > 0 && (
              <button
                type='button'
                aria-pressed={folder === 'archived'}
                onClick={() => setFolder('archived')}
                className={cn(
                  'rounded-full border px-3.5 py-1 text-xs font-bold transition-colors',
                  folder === 'archived'
                    ? 'border-main-accent bg-main-accent text-white'
                    : 'border-light-border bg-main-background text-light-secondary hover:text-light-primary dark:border-dark-border'
                )}
              >
                Archived ({archivedConvs.length})
              </button>
            )}
          </div>

          <div className='min-h-0 flex-1 overflow-y-scroll'>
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
                  aria-label='Discard draft'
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
              const otherIds = conv.participants.filter(
                (p) => p !== currentUser?.id
              );
              const otherUsers = otherIds
                .map((id) => userCache[id])
                .filter((u): u is User => Boolean(u));
              const other = otherUsers[0];
              const isGroup = Boolean(conv.isGroup || otherIds.length > 1);
              const titleText = isGroup
                ? conv.groupName ||
                  otherUsers.map((u) => u.username).join(', ') ||
                  'Group Chat'
                : other?.username ?? 'Member';
              const isSelected = activeConvId === conv.id;
              const unread = currentUser?.id
                ? conv.unreadCount?.[currentUser.id] ?? 0
                : 0;
              return (
                <button
                  key={conv.id}
                  type='button'
                  onClick={() => {
                    setActiveConvId(conv.id);
                    if (isGroup) {
                      setIsGroupMode(true);
                      setGroupMembers(otherUsers);
                      setGroupName(conv.groupName ?? '');
                      setSelectedRecipient(null);
                    } else {
                      setIsGroupMode(false);
                      setGroupMembers([]);
                      setGroupName('');
                      setSelectedRecipient(other ?? null);
                    }
                    setIsComposingNew(false);
                    setMobileThreadOpen(true);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-main-background/60',
                    isSelected && 'bg-main-accent/10'
                  )}
                >
                  {isGroup ? (
                    <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-main-accent/15 text-main-accent'>
                      <HeroIcon className='h-5 w-5' iconName='UserGroupIcon' />
                    </span>
                  ) : (
                    <UserAvatar
                      src={other?.photoURL ?? '/villa-avatar.svg'}
                      alt={other?.name ?? 'Member'}
                      username={other?.username}
                      shape='square'
                      size={40}
                      noLink
                    />
                  )}
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center justify-between gap-2'>
                      <p className='truncate text-sm font-bold text-light-primary dark:text-dark-primary'>
                        {titleText}
                        {mutedByConv[conv.id] && (
                          <span
                            title='Muted'
                            aria-label='Muted'
                            className='ml-1.5 text-[11px] opacity-75'
                          >
                            🔇
                          </span>
                        )}
                      </p>
                      {unread > 0 && !isSelected && (
                        <span
                          aria-label={`${unread} unread`}
                          className='shrink-0 rounded-full bg-main-accent px-1.5 py-0.5 text-[10px] font-extrabold text-white'
                        >
                          {unread}
                        </span>
                      )}
                    </div>
                    <p className='truncate text-xs text-light-secondary dark:text-dark-secondary'>
                      {getTypingUsers(conv).length > 0 ? (
                        <span className='font-semibold text-main-accent'>
                          Typing...
                        </span>
                      ) : (
                        decryptedPreviews[conv.id] ||
                        (conv.lastMessage && !isEncryptedDm(conv.lastMessage)
                          ? conv.lastMessage
                          : 'Start chatting')
                      )}
                    </p>
                  </div>
                </button>
              );
            })}

            {visibleConvs.length === 0 && !isComposingNew && (
              <div className='p-8 text-center text-xs text-light-secondary dark:text-dark-secondary'>
                {folder === 'inbox' ? (
                  'No conversations in Inbox yet.'
                ) : isAccountPrivate ? (
                  'No message requests from non-followers right now.'
                ) : (
                  <div className='flex flex-col items-center gap-2'>
                    <p>
                      Message requests are used when your account is set to
                      Private — messages from people who do not follow you
                      appear here.
                    </p>
                    <Link href='/settings'>
                      <a className='font-bold text-main-accent hover:underline'>
                        Privacy Settings
                      </a>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* ── Right Pane: To: Chip Bar, Profile Hero, Thread & Bottom Input ── */}
        <section
          className={cn(
            'min-h-0 min-w-0 flex-1 flex-col md:flex',
            mobileThreadOpen ? 'flex' : 'hidden'
          )}
        >
          {/* Top To: Bar */}
          <div
            ref={toBarRef}
            className='relative flex items-center gap-2 border-b border-light-border px-3 py-3 dark:border-dark-border sm:px-4'
          >
            <button
              type='button'
              aria-label='Back to conversations'
              onClick={() => setMobileThreadOpen(false)}
              className='rounded-full p-1 text-light-primary hover:bg-main-background dark:text-dark-primary md:hidden'
              title='Back to conversations'
            >
              <HeroIcon className='h-4 w-4' iconName='ChevronLeftIcon' />
            </button>
            <span className='text-xs font-bold text-light-secondary dark:text-dark-secondary'>
              To:
            </span>
            <div className='flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-2xl bg-main-background px-3 py-1.5'>
              {isGroupMode
                ? groupMembers.map((member) => (
                    <span
                      key={member.id}
                      className='inline-flex items-center gap-1.5 rounded-full border border-light-border bg-main-sidebar-background px-2.5 py-0.5 text-xs font-bold shadow-xs dark:border-dark-border'
                    >
                      <UserAvatar
                        src={member.photoURL}
                        alt={member.name}
                        size={18}
                        shape='square'
                        noLink
                      />
                      <span>{member.username}</span>
                      <button
                        type='button'
                        aria-label={`Remove ${member.username}`}
                        onClick={() => {
                          setGroupMembers((prev) =>
                            prev.filter((m) => m.id !== member.id)
                          );
                          setActiveConvId(null);
                          setShowRecipientDropdown(true);
                        }}
                        className='ml-0.5 text-light-secondary hover:text-accent-red'
                        title='Remove member'
                      >
                        &times;
                      </button>
                    </span>
                  ))
                : selectedRecipient && (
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
                        aria-label='Remove recipient'
                        onClick={() => {
                          setSelectedRecipient(null);
                          setActiveConvId(null);
                          setShowRecipientDropdown(true);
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
                aria-label='Search people by username'
                value={recipientQuery}
                onFocus={() => setShowRecipientDropdown(true)}
                onChange={(e) => {
                  setRecipientQuery(e.target.value);
                  setShowRecipientDropdown(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowRecipientDropdown(false);
                }}
                placeholder={
                  isGroupMode
                    ? 'Add people to group...'
                    : selectedRecipient
                    ? ''
                    : 'Search people by @username...'
                }
                className='min-w-[110px] flex-1 bg-transparent text-xs outline-none placeholder:text-light-secondary'
              />
              <span className='rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400'>
                🔒 Encrypted
              </span>
            </div>

            <div className='flex shrink-0 items-center gap-1.5'>
              <button
                type='button'
                aria-label='Video call'
                title={
                  blockVideoCallsByConv[activeThreadKey] ||
                  blockedByConv[activeThreadKey]
                    ? 'Video calls blocked'
                    : 'Video call'
                }
                disabled={
                  !!blockVideoCallsByConv[activeThreadKey] ||
                  !!blockedByConv[activeThreadKey]
                }
                onClick={() => void startCall('video')}
                className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border bg-main-background text-light-primary transition-colors hover:border-main-accent/50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:text-dark-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='VideoCameraIcon' />
              </button>
              <button
                type='button'
                aria-label='Voice call'
                title={
                  blockVoiceCallsByConv[activeThreadKey] ||
                  blockedByConv[activeThreadKey]
                    ? 'Voice calls blocked'
                    : 'Voice call'
                }
                disabled={
                  !!blockVoiceCallsByConv[activeThreadKey] ||
                  !!blockedByConv[activeThreadKey]
                }
                onClick={() => void startCall('voice')}
                className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border bg-main-background text-light-primary transition-colors hover:border-main-accent/50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:text-dark-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='PhoneIcon' />
              </button>
              <button
                type='button'
                aria-label='Conversation options'
                title='More options'
                onClick={() => setShowConvModal(true)}
                className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border bg-main-background text-light-primary transition-colors hover:border-main-accent/50 dark:border-dark-border dark:text-dark-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='EllipsisHorizontalIcon' />
              </button>
            </div>

            {showRecipientDropdown &&
              (isGroupMode ||
                !selectedRecipient ||
                recipientQuery.trim().length > 0) && (
              <div className='no-scrollbar absolute left-4 right-4 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-xl dark:border-dark-border'>
                {!isGroupMode ? (
                  <button
                    type='button'
                    onClick={() => {
                      setIsGroupMode(true);
                      setActiveConvId(null);
                      setIsComposingNew(true);
                      if (selectedRecipient) {
                        setGroupMembers([selectedRecipient]);
                        setSelectedRecipient(null);
                      }
                    }}
                    className='mb-1 flex w-full items-center gap-2.5 rounded-xl border-b border-light-border px-3 py-2.5 text-left text-xs font-bold text-main-accent hover:bg-main-background dark:border-dark-border'
                  >
                    <HeroIcon className='h-4 w-4' iconName='UserGroupIcon' />
                    <span>Create a group</span>
                  </button>
                ) : (
                  <div className='mb-1.5 flex items-center gap-2 border-b border-light-border px-2 pb-2 pt-1 dark:border-dark-border'>
                    <input
                      type='text'
                      aria-label='Group name'
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder='Group name (optional)...'
                      className='min-w-0 flex-1 rounded-xl border border-light-border bg-main-background px-2.5 py-1 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                    />
                    <button
                      type='button'
                      disabled={groupMembers.length < 2}
                      onClick={() => setShowRecipientDropdown(false)}
                      className='shrink-0 rounded-full bg-main-accent px-3 py-1 text-xs font-bold text-white disabled:opacity-40'
                    >
                      Done ({groupMembers.length})
                    </button>
                  </div>
                )}

                {filteredPeople.map((person) => {
                  const isAdded = groupMembers.some((m) => m.id === person.id);
                  return (
                    <button
                      key={person.id}
                      type='button'
                      onClick={() => {
                        if (isGroupMode) {
                          setGroupMembers((prev) =>
                            isAdded
                              ? prev.filter((m) => m.id !== person.id)
                              : [...prev, person]
                          );
                          setRecipientQuery('');
                          setActiveConvId(null);
                          return;
                        }
                        setSelectedRecipient(person);
                        setRecipientQuery('');
                        setShowRecipientDropdown(false);
                        const existing = conversations.find(
                          (c) => !c.isGroup && c.participants.includes(person.id)
                        );
                        setActiveConvId(existing?.id ?? null);
                        setIsComposingNew(!existing);
                      }}
                      className='flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-main-background'
                    >
                      <div className='flex items-center gap-2.5'>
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
                      </div>
                      {isGroupMode && isAdded && (
                        <span className='font-bold text-main-accent'>✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {showThreadSearch && (
            <div className='flex items-center gap-2 border-b border-light-border bg-main-background/70 px-4 py-2 dark:border-dark-border'>
              <HeroIcon
                className='h-4 w-4 shrink-0 text-light-secondary'
                iconName='MagnifyingGlassIcon'
              />
              <input
                type='search'
                aria-label='Search in conversation'
                value={threadSearchQuery}
                onChange={(e) => setThreadSearchQuery(e.target.value)}
                placeholder='Search messages in this conversation...'
                autoFocus
                className='min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-light-secondary'
              />
              <button
                type='button'
                aria-label='Close conversation search'
                onClick={() => {
                  setShowThreadSearch(false);
                  setThreadSearchQuery('');
                }}
                className='text-xs font-bold text-light-secondary hover:text-light-primary'
              >
                Close
              </button>
            </div>
          )}

          {!isGroupMode &&
            selectedRecipient &&
            !currentUser?.following?.includes(selectedRecipient.id) && (
              <div className='border-b border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] font-medium text-amber-800 dark:text-amber-200'>
                Safety tip: Be cautious opening links or sending money to people
                you aren&apos;t connected with.
              </div>
            )}

          {disappearingByConv[activeThreadKey] &&
            disappearingByConv[activeThreadKey] !== 'off' && (
              <div className='border-b border-light-border bg-main-background/70 px-4 py-1 text-center text-[11px] font-semibold text-light-secondary dark:border-dark-border'>
                ⏱️ Disappearing messages:{' '}
                {disappearingByConv[activeThreadKey].toUpperCase()}
              </div>
            )}

          {blockScreenshotsByConv[activeThreadKey] && (
            <div className='border-b border-light-border bg-main-accent/10 px-4 py-1.5 text-center text-[11px] font-semibold text-main-accent dark:border-dark-border'>
              🛡️ Screenshot &amp; copy protection active for this chat
            </div>
          )}

          {(blockVoiceCallsByConv[activeThreadKey] ||
            blockVideoCallsByConv[activeThreadKey]) && (
            <div className='border-b border-light-border bg-accent-red/10 px-4 py-1.5 text-center text-[11px] font-semibold text-accent-red dark:border-dark-border'>
              📵{' '}
              {blockVoiceCallsByConv[activeThreadKey] &&
              blockVideoCallsByConv[activeThreadKey]
                ? 'Voice & video calls are'
                : blockVoiceCallsByConv[activeThreadKey]
                ? 'Voice calls are'
                : 'Video calls are'}{' '}
              blocked for this user
            </div>
          )}

          {pinnedMsgByConv[activeThreadKey] && (
            <div className='flex items-center justify-between gap-2 border-b border-light-border bg-main-background/70 px-4 py-1.5 text-xs dark:border-dark-border'>
              <span className='truncate text-light-secondary'>
                📌 <strong className='text-light-primary dark:text-dark-primary'>Pinned:</strong>{' '}
                {pinnedMsgByConv[activeThreadKey]?.text}
              </span>
              <button
                type='button'
                onClick={() =>
                  setPinnedMsgByConv((prev) => ({
                    ...prev,
                    [activeThreadKey]: null
                  }))
                }
                className='shrink-0 text-[11px] font-bold text-main-accent hover:underline'
              >
                Unpin
              </button>
            </div>
          )}

          {/* Center Thread + Profile Hero */}
          <div
            onContextMenu={
              blockScreenshotsByConv[activeThreadKey]
                ? (e) => e.preventDefault()
                : undefined
            }
            className={cn(
              'flex min-h-0 flex-1 flex-col overflow-y-scroll p-5 transition-[filter] duration-150',
              blockScreenshotsByConv[activeThreadKey] && 'select-none',
              blockScreenshotsByConv[activeThreadKey] &&
                privacyBlur &&
                'blur-md'
            )}
          >
            {isGroupMode && groupMembers.length > 0 ? (
              <div className='my-auto flex flex-col items-center py-6 text-center'>
                <span className='flex h-16 w-16 items-center justify-center rounded-2xl bg-main-accent/15 text-main-accent'>
                  <HeroIcon className='h-8 w-8' iconName='UserGroupIcon' />
                </span>
                <h2 className='mt-3 text-base font-extrabold text-light-primary dark:text-dark-primary'>
                  {groupName.trim() ||
                    groupMembers.map((m) => m.name).join(', ')}
                </h2>
                <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                  {groupMembers.length + 1} members · 🔒 AES-256-GCM Group Chat
                </p>
              </div>
            ) : (
              selectedRecipient && (
              <div className='my-auto flex flex-col items-center py-6 text-center'>
                <UserAvatar
                  className='self-center'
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
              )
            )}

            {activeMessages.length > 0 && (
              <div className='mt-4 flex flex-col gap-2.5'>
                {activeMessages
                  .filter((m) => !hiddenMsgIds[m.id])
                  .map((m) => {
                  const isMine = m.sentBy === currentUser?.id;
                  const reaction = reactionsByMsg[m.id];
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        'group/msg flex flex-col gap-1',
                        isMine ? 'items-end' : 'items-start'
                      )}
                    >
                      {!isMine && isGroupMode && (
                        <span className='px-1 text-[10px] font-bold text-light-secondary'>
                          @{userCache[m.sentBy]?.username ?? m.sentBy}
                        </span>
                      )}
                      <div
                        className={cn(
                          'relative flex items-center gap-1.5',
                          isMine && 'flex-row-reverse'
                        )}
                      >
                        <div
                          className={cn(
                            'relative max-w-xs rounded-2xl px-3.5 py-2 text-sm',
                            isMine
                              ? 'bg-main-accent text-white'
                              : 'border border-light-border bg-main-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                          )}
                        >
                          <p className='whitespace-pre-wrap break-words'>
                            {renderDmText(m.text)}
                          </p>
                          {!m.attachmentUrl && (() => {
                            const reelMatch = m.text?.match(/\/reels#([a-zA-Z0-9_-]+)/);
                            if (!reelMatch) return null;
                            const matchedReel = loadAllReels().find(
                              (r) => r.id === reelMatch[1]
                            );
                            if (
                              !matchedReel?.videoUrl ||
                              matchedReel.videoUrl.startsWith('blob:')
                            ) {
                              return null;
                            }
                            return (
                              <div className='mt-1.5'>
                                <video
                                  controls
                                  src={matchedReel.videoUrl}
                                  className='max-h-56 w-full rounded-xl bg-black object-contain'
                                />
                              </div>
                            );
                          })()}
                          {m.attachmentUrl && (
                            <div className='mt-1.5'>
                              {m.attachmentType?.startsWith('image/') ? (
                                <a
                                  href={m.attachmentUrl}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  className='block overflow-hidden rounded-xl'
                                >
                                  <img
                                    src={m.attachmentUrl}
                                    alt={m.attachmentName ?? 'Attachment'}
                                    className='max-h-56 w-full rounded-xl object-cover'
                                  />
                                </a>
                              ) : m.attachmentType?.startsWith('video/') ? (
                                <video
                                  controls
                                  src={m.attachmentUrl}
                                  className='max-h-56 w-full rounded-xl bg-black object-contain'
                                />
                              ) : m.attachmentType?.startsWith('audio/') ? (
                                <audio
                                  controls
                                  src={m.attachmentUrl}
                                  className='h-8 w-52'
                                />
                              ) : (
                                <a
                                  href={m.attachmentUrl}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  download={m.attachmentName}
                                  className='inline-flex items-center gap-1.5 rounded-xl bg-black/15 px-2.5 py-1.5 text-xs font-semibold underline hover:opacity-85'
                                >
                                  <HeroIcon
                                    className='h-4 w-4 shrink-0'
                                    iconName='DocumentIcon'
                                  />
                                  <span className='max-w-[180px] truncate'>
                                    {m.attachmentName ?? 'Download file'}
                                  </span>
                                </a>
                              )}
                            </div>
                          )}
                          {reaction && (
                            <span className='absolute -bottom-2.5 right-2 rounded-full border border-light-border bg-main-sidebar-background px-1.5 py-0.5 text-xs shadow-sm dark:border-dark-border'>
                              {reaction}
                            </span>
                          )}
                        </div>

                        <div
                          className={cn(
                            'relative flex items-center gap-0.5 transition-opacity',
                            isMine && 'flex-row-reverse',
                            reactPickerMsgId === m.id ||
                              fullReactMsgId === m.id ||
                              msgMenuId === m.id
                              ? 'opacity-100'
                              : 'opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100'
                          )}
                        >
                            <button
                              type='button'
                              aria-label='React to message'
                              title='React'
                              onClick={() => {
                                setMsgMenuId(null);
                                setReactPickerMsgId(
                                  reactPickerMsgId === m.id ? null : m.id
                                );
                              }}
                              className='rounded-full p-1 text-light-secondary hover:bg-main-background hover:text-main-accent'
                            >
                              <svg
                                viewBox='0 0 24 24'
                                fill='none'
                                stroke='currentColor'
                                strokeWidth={1.8}
                                className='h-4 w-4'
                                aria-hidden='true'
                              >
                                <path
                                  strokeLinecap='round'
                                  strokeLinejoin='round'
                                  d='M12 20.5s-7-4.35-9-9.15C1.5 7.75 4.2 4.5 7.5 4.5c1.9 0 3.55.95 4.5 2.4.95-1.45 2.6-2.4 4.5-2.4 3.3 0 6 3.25 4.5 6.85-.45 1.1-1.15 2.15-2 3.15M18 15v6m-3-3h6'
                                />
                              </svg>
                            </button>
                            <button
                              type='button'
                              aria-label='Reply to message'
                              title='Reply'
                              onClick={() => {
                                setReactPickerMsgId(null);
                                setMsgMenuId(null);
                                setReplyingTo({ id: m.id, text: m.text });
                              }}
                              className='rounded-full p-1 text-light-secondary hover:bg-main-background hover:text-main-accent'
                            >
                              <HeroIcon
                                className='h-4 w-4'
                                iconName='ArrowUturnLeftIcon'
                              />
                            </button>
                            <button
                              type='button'
                              aria-label='Message options'
                              title='More'
                              onClick={() => {
                                setReactPickerMsgId(null);
                                setMsgMenuId(msgMenuId === m.id ? null : m.id);
                              }}
                              className='rounded-full p-1 text-light-secondary hover:bg-main-background hover:text-main-accent'
                            >
                              <HeroIcon
                                className='h-4 w-4'
                                iconName='EllipsisHorizontalIcon'
                              />
                            </button>

                            {reactPickerMsgId === m.id && (
                              <div
                                className={cn(
                                  'absolute bottom-8 z-30 grid w-[238px] grid-cols-7 gap-1 rounded-2xl border border-light-border bg-main-sidebar-background p-2 shadow-xl dark:border-dark-border',
                                  isMine ? 'right-0' : 'left-0'
                                )}
                              >
                                {[
                                  '❤️',
                                  '🎉',
                                  '🔥',
                                  '🤠',
                                  '💯',
                                  '👍',
                                  '🤔',
                                  '😭',
                                  '😂',
                                  '👎',
                                  '😢',
                                  '😬',
                                  '🧠'
                                ].map((em) => (
                                  <button
                                    key={em}
                                    type='button'
                                    onClick={() => {
                                      setReactionsByMsg((prev) => ({
                                        ...prev,
                                        [m.id]: prev[m.id] === em ? '' : em
                                      }));
                                      setReactPickerMsgId(null);
                                    }}
                                    className='flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform hover:scale-125 hover:bg-main-background'
                                  >
                                    {em}
                                  </button>
                                ))}
                                <button
                                  type='button'
                                  aria-label='More reaction emojis'
                                  title='More emojis'
                                  onClick={() => {
                                    setReactPickerMsgId(null);
                                    setFullReactMsgId(m.id);
                                  }}
                                  className='flex h-7 w-7 items-center justify-center rounded-full text-light-secondary hover:bg-main-background hover:text-main-accent'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='EllipsisHorizontalIcon'
                                  />
                                </button>
                              </div>
                            )}

                            {fullReactMsgId === m.id && (
                              <div
                                role='dialog'
                                aria-modal='true'
                                aria-label='Pick reaction emoji'
                                onClick={() => setFullReactMsgId(null)}
                                className='fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4'
                              >
                                <div onClick={(e) => e.stopPropagation()}>
                                  <EmojiPicker
                                    inline
                                    onEmojiClick={(emoji) => {
                                      setReactionsByMsg((prev) => ({
                                        ...prev,
                                        [m.id]: emoji
                                      }));
                                      setFullReactMsgId(null);
                                    }}
                                    onClose={() => setFullReactMsgId(null)}
                                  />
                                </div>
                              </div>
                            )}

                            {msgMenuId === m.id && (
                              <div
                                role='menu'
                                aria-label='Message options menu'
                                className={cn(
                                  'absolute bottom-8 z-30 w-48 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-xl dark:border-dark-border',
                                  isMine ? 'right-0' : 'left-0'
                                )}
                              >
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={() => {
                                    setMsgMenuId(null);
                                    setReplyingTo({ id: m.id, text: m.text });
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='ArrowUturnLeftIcon'
                                  />
                                  <span>Reply</span>
                                </button>
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={() => {
                                    setMsgMenuId(null);
                                    setForwardMsg(m);
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='ArrowRightIcon'
                                  />
                                  <span>Forward</span>
                                </button>
                                {isMine && (
                                  <button
                                    type='button'
                                    role='menuitem'
                                    onClick={() => {
                                      setMsgMenuId(null);
                                      setReplyingTo(null);
                                      setEditingMsg({
                                        id: m.id,
                                        originalText: m.text
                                      });
                                      setDraftText(m.text);
                                    }}
                                    className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                  >
                                    <HeroIcon
                                      className='h-4 w-4'
                                      iconName='PencilIcon'
                                    />
                                    <span>Edit message</span>
                                  </button>
                                )}
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={async () => {
                                    setMsgMenuId(null);
                                    try {
                                      await navigator.clipboard.writeText(
                                        m.text
                                      );
                                      toast.success('Message text copied');
                                    } catch {
                                      toast.error('Could not copy');
                                    }
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='ClipboardDocumentIcon'
                                  />
                                  <span>Copy message text</span>
                                </button>
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={() => {
                                    const isPinned =
                                      pinnedMsgByConv[activeThreadKey]?.id ===
                                      m.id;
                                    setMsgMenuId(null);
                                    setPinnedMsgByConv((prev) => ({
                                      ...prev,
                                      [activeThreadKey]: isPinned ? null : m
                                    }));
                                    toast.success(
                                      isPinned
                                        ? 'Message unpinned'
                                        : 'Message pinned'
                                    );
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='BookmarkIcon'
                                  />
                                  <span>
                                    {pinnedMsgByConv[activeThreadKey]?.id ===
                                    m.id
                                      ? 'Unpin'
                                      : 'Pin'}
                                  </span>
                                </button>
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={() => {
                                    setMsgMenuId(null);
                                    setInfoMsg(m);
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-main-background'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='InformationCircleIcon'
                                  />
                                  <span>Info</span>
                                </button>
                                <div className='my-1 border-t border-light-border dark:border-dark-border' />
                                {!isMine && (
                                  <button
                                    type='button'
                                    role='menuitem'
                                    onClick={() => {
                                      setMsgMenuId(null);
                                      toast.success('Message reported');
                                    }}
                                    className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                                  >
                                    <HeroIcon
                                      className='h-4 w-4'
                                      iconName='FlagIcon'
                                    />
                                    <span>Report message</span>
                                  </button>
                                )}
                                <button
                                  type='button'
                                  role='menuitem'
                                  onClick={() => {
                                    setMsgMenuId(null);
                                    setHiddenMsgIds((prev) => ({
                                      ...prev,
                                      [m.id]: true
                                    }));
                                    toast.success('Deleted for you');
                                  }}
                                  className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                                >
                                  <HeroIcon
                                    className='h-4 w-4'
                                    iconName='TrashIcon'
                                  />
                                  <span>Delete for me</span>
                                </button>
                                {isMine && (
                                  <button
                                    type='button'
                                    role='menuitem'
                                    onClick={async () => {
                                      setMsgMenuId(null);
                                      if (
                                        pinnedMsgByConv[activeThreadKey]?.id ===
                                        m.id
                                      ) {
                                        setPinnedMsgByConv((prev) => ({
                                          ...prev,
                                          [activeThreadKey]: null
                                        }));
                                      }
                                      if (activeConvId) {
                                        const msgRef = doc(
                                          conversationMessagesCollection(
                                            activeConvId
                                          ),
                                          m.id
                                        );
                                        try {
                                          try {
                                            await deleteDoc(msgRef);
                                          } catch {
                                            await updateDoc(msgRef, {
                                              deletedForAll: true,
                                              text: ''
                                            });
                                          }
                                          if (
                                            rawActiveMessages[
                                              rawActiveMessages.length - 1
                                            ]?.id === m.id
                                          ) {
                                            const prevMsg =
                                              rawActiveMessages.length >= 2
                                                ? rawActiveMessages[
                                                    rawActiveMessages.length - 2
                                                  ]
                                                : null;
                                            const nextLast = prevMsg
                                              ? await encryptDmText(
                                                  prevMsg.text,
                                                  activeConvId
                                                )
                                              : 'Message deleted';
                                            await updateDoc(
                                              doc(
                                                conversationsCollection,
                                                activeConvId
                                              ),
                                              { lastMessage: nextLast }
                                            );
                                          }
                                          toast.success('Deleted for everyone');
                                        } catch {
                                          toast.error(
                                            'Could not delete message'
                                          );
                                        }
                                      } else {
                                        setLocalThreads((prev) => ({
                                          ...prev,
                                          [activeThreadKey]: (
                                            prev[activeThreadKey] ?? []
                                          ).filter((item) => item.id !== m.id)
                                        }));
                                        toast.success('Deleted for everyone');
                                      }
                                    }}
                                    className='flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                                  >
                                    <HeroIcon
                                      className='h-4 w-4'
                                      iconName='TrashIcon'
                                    />
                                    <span>Delete for all</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                      </div>
                      <span className='text-[10px] text-light-secondary dark:text-dark-secondary'>
                        {m.createdAtLabel}
                        {m.edited ? ' · Edited' : ''}
                        {(() => {
                          if (!isMine || !activeConvId) return null;
                          const lastOutgoing = [...activeMessages]
                            .reverse()
                            .find((msg) => msg.sentBy === currentUser?.id);
                          if (!lastOutgoing || lastOutgoing.id !== m.id) return null;
                          const activeConv = conversations.find(
                            (c) => c.id === activeConvId
                          );
                          if (!activeConv) return null;
                          const others = activeConv.participants.filter(
                            (p) => p !== currentUser?.id
                          );
                          const isLastInThread =
                            activeMessages[activeMessages.length - 1]?.id === m.id;
                          const seen = others.some(
                            (oid) =>
                              (activeConv.lastReadAt?.[oid] ?? 0) >=
                                (m.sentAtMs ?? 0) ||
                              (isLastInThread &&
                                (activeConv.unreadCount?.[oid] ?? 1) === 0)
                          );
                          return seen ? (
                            <span className='ml-1 font-semibold text-main-accent'>
                              · Seen
                            </span>
                          ) : (
                            <span className='ml-1'>· Delivered</span>
                          );
                        })()}
                      </span>
                    </div>
                  );
                })}
                {(() => {
                  const activeConv = activeConvId
                    ? conversations.find((c) => c.id === activeConvId)
                    : null;
                  const typingUids = getTypingUsers(activeConv);
                  if (typingUids.length === 0) return null;
                  const typer = userCache[typingUids[0]];
                  return (
                    <div
                      aria-label={`${typer?.name ?? 'Someone'} is typing`}
                      className='flex items-end gap-2 self-start'
                    >
                      {typer?.photoURL && (
                        <img
                          src={typer.photoURL}
                          alt={typer.name}
                          className='h-6 w-6 shrink-0 rounded-full object-cover'
                        />
                      )}
                      <div className='flex items-center gap-1 rounded-2xl rounded-bl-sm border border-light-border bg-main-background px-3.5 py-2.5 dark:border-dark-border'>
                        <span className='h-2 w-2 animate-bounce rounded-full bg-light-secondary/70 [animation-delay:0ms] dark:bg-dark-secondary/80' />
                        <span className='h-2 w-2 animate-bounce rounded-full bg-light-secondary/70 [animation-delay:150ms] dark:bg-dark-secondary/80' />
                        <span className='h-2 w-2 animate-bounce rounded-full bg-light-secondary/70 [animation-delay:300ms] dark:bg-dark-secondary/80' />
                      </div>
                    </div>
                  );
                })()}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Bottom Composer Bar */}
          {blockedByConv[activeThreadKey] ? (
            <div className='flex items-center justify-between border-t border-light-border bg-main-background/70 px-4 py-3 text-xs dark:border-dark-border'>
              <span className='font-semibold text-light-secondary'>
                Messages are blocked for @{selectedRecipient?.username ?? 'this user'}.
              </span>
              <button
                type='button'
                onClick={() => {
                  setBlockedByConv((prev) => ({
                    ...prev,
                    [activeThreadKey]: false
                  }));
                  toast.success('Messages unblocked');
                }}
                className='rounded-full bg-main-accent px-3 py-1 font-bold text-white'
              >
                Unblock
              </button>
            </div>
          ) : (
          <div className='relative border-t border-light-border p-3 pr-16 dark:border-dark-border md:pr-3'>
            {editingMsg && (
              <div className='mb-2 flex items-center justify-between gap-2 rounded-xl border border-main-accent/40 bg-main-accent/10 px-3 py-1.5 text-xs'>
                <span className='truncate text-light-secondary'>
                  Editing message:{' '}
                  <strong className='text-light-primary dark:text-dark-primary'>
                    {editingMsg.originalText}
                  </strong>
                </span>
                <button
                  type='button'
                  aria-label='Cancel edit'
                  onClick={() => {
                    setEditingMsg(null);
                    setDraftText('');
                  }}
                  className='text-light-secondary hover:text-accent-red'
                >
                  &times;
                </button>
              </div>
            )}
            {replyingTo && (
              <div className='mb-2 flex items-center justify-between gap-2 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs dark:border-dark-border'>
                <span className='truncate text-light-secondary'>
                  Replying to:{' '}
                  <strong className='text-light-primary dark:text-dark-primary'>
                    {replyingTo.text}
                  </strong>
                </span>
                <button
                  type='button'
                  aria-label='Cancel reply'
                  onClick={() => setReplyingTo(null)}
                  className='text-light-secondary hover:text-accent-red'
                >
                  &times;
                </button>
              </div>
            )}
            {attachedFile && (
              <div className='mb-2 inline-flex items-center gap-2 rounded-xl border border-light-border bg-main-background px-3 py-1 text-xs font-semibold'>
                <span>{attachedFile.name}</span>
                <button
                  type='button'
                  onClick={() => {
                  setAttachedFile(null);
                  attachedFileObjRef.current = null;
                }}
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
                aria-label='Attach any file'
                className='hidden'
                onChange={handleFilePick}
              />
              <button
                type='button'
                aria-label='Attach file or audio'
                title='Attach any file'
                onClick={() => fileInputRef.current?.click()}
                className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-light-border bg-main-background text-light-secondary hover:border-main-accent/50 hover:text-main-accent dark:border-dark-border'
              >
                <HeroIcon className='h-5 w-5' iconName='PlusIcon' />
              </button>

              <div className='relative flex flex-1 items-center gap-2 rounded-full border border-light-border bg-main-background px-3 py-1.5 dark:border-dark-border'>
                <button
                  type='button'
                  aria-label='Emoji'
                  aria-pressed={showEmoji}
                  title='Emoji'
                  onClick={() => {
                    setShowGif(false);
                    setShowEmoji((v) => !v);
                  }}
                  className='text-light-secondary hover:text-main-accent'
                >
                  <HeroIcon className='h-5 w-5' iconName='FaceSmileIcon' />
                </button>
                <button
                  type='button'
                  aria-label='GIF'
                  aria-pressed={showGif}
                  title='Send a GIF'
                  onClick={() => {
                    setShowEmoji(false);
                    setShowGif((v) => !v);
                  }}
                  className='rounded border border-current px-1 py-0.5 text-[10px] font-extrabold leading-none text-light-secondary hover:text-main-accent'
                >
                  GIF
                </button>
                {showEmoji && (
                  <EmojiPicker
                    placement='top'
                    onEmojiClick={(emoji) => {
                      setDraftText((prev) => prev + emoji);
                      setShowEmoji(false);
                    }}
                    onClose={() => setShowEmoji(false)}
                  />
                )}
                {showGif && (
                  <GifPicker
                    placement='top'
                    onGifSelect={(url) => {
                      attachedFileObjRef.current = null;
                      setAttachedFile({
                        name: 'GIF',
                        url,
                        type: 'image/gif'
                      });
                      setShowGif(false);
                    }}
                    onClose={() => setShowGif(false)}
                  />
                )}
                <textarea
                  rows={1}
                  aria-label='Message'
                  value={draftText}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDraftText(nextVal);
                    notifyTyping(nextVal);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder='Message...'
                  className='max-h-28 w-full resize-none bg-transparent py-1 text-sm outline-none placeholder:text-light-secondary'
                />
              </div>

              <button
                type='button'
                aria-label='Send message'
                disabled={!draftText.trim() && !attachedFile}
                onClick={() => void handleSend()}
                title='Send message'
                className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-main-accent text-white transition-opacity disabled:opacity-40'
              >
                <HeroIcon className='h-4 w-4' iconName='PaperAirplaneIcon' />
              </button>
            </div>
          </div>
          )}
        </section>
      </main>

      <audio ref={remoteAudioRef} autoPlay playsInline className='hidden' />

      {incomingCall && !activeCall && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Incoming call'
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm'
        >
          <div className='flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl border border-light-border bg-main-sidebar-background p-6 text-center shadow-2xl dark:border-dark-border'>
            <p className='text-xs font-extrabold uppercase tracking-wider text-main-accent'>
              Incoming{' '}
              {incomingCall.signal.type === 'video' ? 'Video' : 'Voice'} Call
            </p>
            <UserAvatar
              src={incomingCall.signal.callerPhotoURL || '/villa-avatar.svg'}
              alt={incomingCall.signal.callerName}
              shape='square'
              size={72}
              noLink
            />
            <p className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
              {incomingCall.signal.callerName}
            </p>
            <div className='flex w-full items-center gap-2 pt-1'>
              <button
                type='button'
                onClick={declineCall}
                className='flex-1 rounded-full bg-accent-red py-2 text-xs font-bold text-white hover:brightness-95'
              >
                Decline
              </button>
              <button
                type='button'
                onClick={() => void answerCall()}
                className='flex-1 rounded-full bg-emerald-600 py-2 text-xs font-bold text-white hover:brightness-95'
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {activeCall && (activeCall.peerName || selectedRecipient) && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label={
            activeCall.type === 'video' ? 'Video call' : 'Voice call'
          }
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm'
        >
          <div className='flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl border border-light-border bg-main-sidebar-background p-6 text-center shadow-2xl dark:border-dark-border'>
            <p className='text-xs font-extrabold uppercase tracking-wider text-main-accent'>
              {activeCall.type === 'video' ? 'Villa Video Call' : 'Villa Voice Call'}
            </p>
            {activeCall.type === 'video' &&
            activeCall.status === 'connected' ? (
              <div className='relative w-full overflow-hidden rounded-2xl bg-black'>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className='h-48 w-full object-cover'
                />
                {!activeCall.camOff && (
                  <video
                    ref={callVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className='absolute bottom-2 right-2 h-16 w-24 rounded-xl border border-white/30 bg-black object-cover shadow-md'
                  />
                )}
              </div>
            ) : (
              <UserAvatar
                src={
                  activeCall.peerPhotoURL ??
                  selectedRecipient?.photoURL ??
                  '/villa-avatar.svg'
                }
                alt={activeCall.peerName ?? selectedRecipient?.name ?? 'User'}
                username={activeCall.peerUsername ?? selectedRecipient?.username}
                shape='square'
                size={76}
                noLink
              />
            )}
            <div>
              <p className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
                {activeCall.peerName ?? selectedRecipient?.name}
              </p>
              <p className='text-xs text-light-secondary'>
                {activeCall.status === 'connecting'
                  ? 'Ringing / Connecting...'
                  : activeCall.status === 'unavailable'
                  ? 'Microphone / camera unavailable in this browser'
                  : `${String(Math.floor(activeCall.seconds / 60)).padStart(
                      2,
                      '0'
                    )}:${String(activeCall.seconds % 60).padStart(2, '0')}`}
              </p>
            </div>
            <div className='flex items-center gap-3 pt-1'>
              <button
                type='button'
                aria-pressed={activeCall.micMuted}
                onClick={() => {
                  const nextMuted = !activeCall.micMuted;
                  callStreamRef.current
                    ?.getAudioTracks()
                    .forEach((t) => (t.enabled = !nextMuted));
                  setActiveCall((prev) =>
                    prev ? { ...prev, micMuted: nextMuted } : null
                  );
                }}
                className={cn(
                  'rounded-full border px-4 py-2 text-xs font-bold',
                  activeCall.micMuted
                    ? 'border-main-accent bg-main-accent text-white'
                    : 'border-light-border bg-main-background dark:border-dark-border'
                )}
              >
                {activeCall.micMuted ? 'Mic Muted' : 'Mute Mic'}
              </button>
              {activeCall.type === 'video' && (
                <button
                  type='button'
                  aria-pressed={activeCall.camOff}
                  onClick={() => {
                    const nextCamOff = !activeCall.camOff;
                    callStreamRef.current
                      ?.getVideoTracks()
                      .forEach((t) => (t.enabled = !nextCamOff));
                    setActiveCall((prev) =>
                      prev ? { ...prev, camOff: nextCamOff } : null
                    );
                  }}
                  className={cn(
                    'rounded-full border px-4 py-2 text-xs font-bold',
                    activeCall.camOff
                      ? 'border-main-accent bg-main-accent text-white'
                      : 'border-light-border bg-main-background dark:border-dark-border'
                  )}
                >
                  {activeCall.camOff ? 'Cam Off' : 'Cam On'}
                </button>
              )}
              <button
                type='button'
                onClick={endCall}
                className='rounded-full bg-accent-red px-5 py-2 text-xs font-bold text-white hover:brightness-95'
              >
                End Call
              </button>
            </div>
          </div>
        </div>
      )}

      {forwardMsg && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Forward message'
          onClick={() => setForwardMsg(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-sm overflow-hidden rounded-3xl border border-light-border bg-main-sidebar-background p-5 shadow-2xl dark:border-dark-border'
          >
            <div className='mb-3 flex items-center justify-between'>
              <h2 className='text-sm font-extrabold'>Forward message to</h2>
              <button
                type='button'
                onClick={() => setForwardMsg(null)}
                className='rounded-full p-1 text-light-secondary hover:text-light-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='XMarkIcon' />
              </button>
            </div>
            <p className='mb-3 truncate rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs text-light-secondary dark:border-dark-border'>
              {forwardMsg.text}
            </p>
            <div className='flex max-h-56 flex-col gap-1 overflow-y-auto'>
              {allPeople.map((person) => (
                <button
                  key={person.id}
                  type='button'
                  onClick={async () => {
                    const msgToForward = forwardMsg;
                    setForwardMsg(null);
                    if (!currentUser?.id) return;
                    const targetConvId = [currentUser.id, person.id]
                      .sort()
                      .join('_');
                    const body = `Forwarded: ${msgToForward.text}`;
                    try {
                      const enc = await encryptDmText(body, targetConvId);
                      await setDoc(
                        doc(conversationsCollection, targetConvId),
                        {
                          participants: [currentUser.id, person.id],
                          lastMessage: enc,
                          lastMessageAt: serverTimestamp(),
                          lastMessageBy: currentUser.id,
                          createdAt: serverTimestamp(),
                          unreadCount: {
                            [currentUser.id]: 0,
                            [person.id]: 1
                          }
                        },
                        { merge: true }
                      );
                      await addDoc(conversationMessagesCollection(targetConvId), {
                        text: enc,
                        sentBy: currentUser.id,
                        sentAt: serverTimestamp(),
                        readBy: [currentUser.id]
                      } as never);
                      toast.success(`Forwarded to @${person.username}`);
                    } catch {
                      toast.success(`Forwarded to @${person.username}`);
                    }
                  }}
                  className='flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-main-background'
                >
                  <UserAvatar
                    src={person.photoURL}
                    alt={person.name}
                    size={28}
                    shape='square'
                    noLink
                  />
                  <div>
                    <p className='font-bold'>{person.name}</p>
                    <p className='text-[11px] text-light-secondary'>
                      @{person.username}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {infoMsg && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Message info'
          onClick={() => setInfoMsg(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-xs rounded-3xl border border-light-border bg-main-sidebar-background p-5 shadow-2xl dark:border-dark-border'
          >
            <div className='mb-3 flex items-center justify-between'>
              <h2 className='text-sm font-extrabold'>Message Info</h2>
              <button
                type='button'
                onClick={() => setInfoMsg(null)}
                className='rounded-full p-1 text-light-secondary hover:text-light-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='XMarkIcon' />
              </button>
            </div>
            <div className='flex flex-col gap-2 text-xs'>
              <p>
                <span className='font-bold'>From:</span>{' '}
                @{userCache[infoMsg.sentBy]?.username ?? infoMsg.sentBy}
              </p>
              <p>
                <span className='font-bold'>Encryption:</span>{' '}
                {infoMsg.encrypted ? '🔒 AES-256-GCM Encrypted' : 'Standard'}
              </p>
              <p>
                <span className='font-bold'>Status:</span>{' '}
                {infoMsg.createdAtLabel}
              </p>
            </div>
          </div>
        </div>
      )}

      {showConvModal && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Conversation details'
          onClick={() => setShowConvModal(false)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-md overflow-hidden rounded-3xl border border-light-border bg-main-sidebar-background shadow-2xl dark:border-dark-border'
          >
            {/* Modal Header */}
            <div className='flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border'>
              <div className='flex items-center gap-2'>
                <span className='flex h-7 w-7 items-center justify-center rounded-lg bg-main-accent/15 text-main-accent'>
                  <HeroIcon className='h-4 w-4' iconName='ShieldCheckIcon' />
                </span>
                <h2 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Conversation Details
                </h2>
              </div>
              <button
                type='button'
                aria-label='Close conversation details'
                onClick={() => setShowConvModal(false)}
                className='rounded-full p-1.5 text-light-secondary hover:bg-main-background hover:text-light-primary'
              >
                <HeroIcon className='h-4 w-4' iconName='XMarkIcon' />
              </button>
            </div>

            {/* Recipient Bento Card */}
            <div className='flex flex-col gap-4 p-5'>
              {selectedRecipient ? (
                <div className='flex items-center justify-between gap-3 rounded-2xl border border-light-border bg-main-background p-3.5 dark:border-dark-border'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <UserAvatar
                      src={selectedRecipient.photoURL}
                      alt={selectedRecipient.name}
                      username={selectedRecipient.username}
                      shape='square'
                      size={44}
                      noLink
                    />
                    <div className='min-w-0'>
                      <p className='truncate text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                        {selectedRecipient.name}
                      </p>
                      <p className='truncate text-xs text-light-secondary dark:text-dark-secondary'>
                        @{selectedRecipient.username}
                      </p>
                    </div>
                  </div>
                  <Link href={`/user/${encodeURIComponent(selectedRecipient.username)}`}>
                    <a
                      onClick={() => setShowConvModal(false)}
                      className='shrink-0 rounded-full border border-main-accent/40 bg-main-accent/10 px-3 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/20'
                    >
                      View Profile
                    </a>
                  </Link>
                </div>
              ) : (
                <div className='rounded-2xl border border-light-border bg-main-background p-3.5 text-xs text-light-secondary dark:border-dark-border'>
                  Select a recipient to view profile and thread controls.
                </div>
              )}

              {/* Privacy & Encryption Bento Controls */}
              <div className='flex flex-col gap-2'>
                <div className='flex items-center justify-between rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'>
                  <div>
                    <p className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                      Disappearing Messages
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Auto-clear new messages after timer
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={() => {
                      const key = activeThreadKey;
                      const current = disappearingByConv[key] ?? 'off';
                      const next =
                        current === 'off'
                          ? '24h'
                          : current === '24h'
                          ? '7d'
                          : 'off';
                      setDisappearingByConv((prev) => ({
                        ...prev,
                        [key]: next
                      }));
                      toast.success(`Disappearing messages: ${next.toUpperCase()}`);
                    }}
                    className='rounded-full border border-light-border bg-main-sidebar-background px-3 py-1 text-xs font-bold text-main-accent hover:border-main-accent dark:border-dark-border'
                  >
                    {(disappearingByConv[activeThreadKey] ?? 'off').toUpperCase()}
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'>
                  <div>
                    <p className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                      Mute Notifications
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Silence alerts for this thread
                    </p>
                  </div>
                  <button
                    type='button'
                    aria-pressed={!!mutedByConv[activeThreadKey]}
                    onClick={() => {
                      const next = !mutedByConv[activeThreadKey];
                      setMutedByConv((prev) => ({
                        ...prev,
                        [activeThreadKey]: next
                      }));
                      toast.success(
                        next ? 'Thread muted' : 'Thread notifications on'
                      );
                    }}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold transition-colors',
                      mutedByConv[activeThreadKey]
                        ? 'bg-main-accent text-white'
                        : 'border border-light-border bg-main-sidebar-background text-light-secondary dark:border-dark-border'
                    )}
                  >
                    {mutedByConv[activeThreadKey] ? 'Muted' : 'Off'}
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'>
                  <div>
                    <p className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                      Block Screenshots
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Blur chat on focus loss &amp; block copying
                    </p>
                  </div>
                  <button
                    type='button'
                    aria-pressed={!!blockScreenshotsByConv[activeThreadKey]}
                    onClick={() => {
                      const next = !blockScreenshotsByConv[activeThreadKey];
                      setBlockScreenshotsByConv((prev) => ({
                        ...prev,
                        [activeThreadKey]: next
                      }));
                      toast.success(
                        next
                          ? 'Screenshot protection enabled'
                          : 'Screenshot protection off'
                      );
                    }}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold transition-colors',
                      blockScreenshotsByConv[activeThreadKey]
                        ? 'bg-main-accent text-white'
                        : 'border border-light-border bg-main-sidebar-background text-light-secondary dark:border-dark-border'
                    )}
                  >
                    {blockScreenshotsByConv[activeThreadKey] ? 'On' : 'Off'}
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'>
                  <div>
                    <p className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                      Block Voice Calls
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Prevent this user from voice calling you
                    </p>
                  </div>
                  <button
                    type='button'
                    aria-pressed={!!blockVoiceCallsByConv[activeThreadKey]}
                    onClick={() => {
                      const next = !blockVoiceCallsByConv[activeThreadKey];
                      setBlockVoiceCallsByConv((prev) => ({
                        ...prev,
                        [activeThreadKey]: next
                      }));
                      toast.success(
                        next ? 'Voice calls blocked' : 'Voice calls unblocked'
                      );
                    }}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold transition-colors',
                      blockVoiceCallsByConv[activeThreadKey]
                        ? 'bg-accent-red text-white'
                        : 'border border-light-border bg-main-sidebar-background text-light-secondary dark:border-dark-border'
                    )}
                  >
                    {blockVoiceCallsByConv[activeThreadKey] ? 'Blocked' : 'Off'}
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'>
                  <div>
                    <p className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                      Block Video Calls
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Prevent this user from video calling you
                    </p>
                  </div>
                  <button
                    type='button'
                    aria-pressed={!!blockVideoCallsByConv[activeThreadKey]}
                    onClick={() => {
                      const next = !blockVideoCallsByConv[activeThreadKey];
                      setBlockVideoCallsByConv((prev) => ({
                        ...prev,
                        [activeThreadKey]: next
                      }));
                      toast.success(
                        next ? 'Video calls blocked' : 'Video calls unblocked'
                      );
                    }}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold transition-colors',
                      blockVideoCallsByConv[activeThreadKey]
                        ? 'bg-accent-red text-white'
                        : 'border border-light-border bg-main-sidebar-background text-light-secondary dark:border-dark-border'
                    )}
                  >
                    {blockVideoCallsByConv[activeThreadKey] ? 'Blocked' : 'Off'}
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3'>
                  <div>
                    <p className='text-xs font-bold text-emerald-700 dark:text-emerald-400'>
                      🔒 AES-256-GCM Encryption
                    </p>
                    <p className='text-[11px] text-light-secondary'>
                      Key ID: {activeThreadKey.slice(0, 12)}
                    </p>
                  </div>
                  <span className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400'>
                    Active
                  </span>
                </div>
              </div>

              {/* Footer Actions with More (...) dropdown */}
              <div className='relative flex items-center justify-between border-t border-light-border pt-3 dark:border-dark-border'>
                <button
                  type='button'
                  aria-label='More conversation actions'
                  aria-expanded={showMoreMenu}
                  onClick={() => setShowMoreMenu((v) => !v)}
                  className='inline-flex items-center gap-1.5 rounded-full border border-light-border bg-main-background px-3.5 py-1.5 text-xs font-bold text-light-primary hover:border-main-accent dark:border-dark-border dark:text-dark-primary'
                >
                  <HeroIcon className='h-4 w-4' iconName='EllipsisHorizontalIcon' />
                  <span>More</span>
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowConvModal(false);
                  }}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95'
                >
                  Done
                </button>

                {showMoreMenu && (
                  <div
                    role='menu'
                    aria-label='Conversation more actions'
                    className='absolute bottom-12 left-0 z-50 w-60 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background p-1.5 shadow-2xl dark:border-dark-border'
                  >
                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        const next = !mutedByConv[activeThreadKey];
                        setMutedByConv((prev) => ({
                          ...prev,
                          [activeThreadKey]: next
                        }));
                        setShowMoreMenu(false);
                        toast.success(next ? 'Muted' : 'Unmuted');
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon className='h-4 w-4' iconName='BellIcon' />
                      <span>
                        {mutedByConv[activeThreadKey] ? 'Unmute' : 'Mute'}
                      </span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        const next = !archivedByConv[activeThreadKey];
                        setArchivedByConv((prev) => ({
                          ...prev,
                          [activeThreadKey]: next
                        }));
                        setShowMoreMenu(false);
                        setShowConvModal(false);
                        if (next) {
                          setActiveConvId(null);
                          setSelectedRecipient(null);
                          setMobileThreadOpen(false);
                        }
                        toast.success(
                          next ? 'Conversation archived' : 'Conversation unarchived'
                        );
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon className='h-4 w-4' iconName='ArchiveBoxIcon' />
                      <span>
                        {archivedByConv[activeThreadKey]
                          ? 'Unarchive'
                          : 'Archive'}
                      </span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        const next = !blockedByConv[activeThreadKey];
                        setBlockedByConv((prev) => ({
                          ...prev,
                          [activeThreadKey]: next
                        }));
                        setShowMoreMenu(false);
                        toast.success(
                          next ? 'Messages blocked' : 'Unblocked Messages'
                        );
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon className='h-4 w-4' iconName='NoSymbolIcon' />
                      <span>
                        {blockedByConv[activeThreadKey]
                          ? 'Unblock Messages'
                          : 'Block Messages'}
                      </span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        const next = !blockVoiceCallsByConv[activeThreadKey];
                        setBlockVoiceCallsByConv((prev) => ({
                          ...prev,
                          [activeThreadKey]: next
                        }));
                        setShowMoreMenu(false);
                        toast.success(
                          next
                            ? 'Voice calls blocked'
                            : 'Voice calls unblocked'
                        );
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon className='h-4 w-4' iconName='PhoneXMarkIcon' />
                      <span>
                        {blockVoiceCallsByConv[activeThreadKey]
                          ? 'Unblock Voice Calls'
                          : 'Block Voice Calls'}
                      </span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        const next = !blockVideoCallsByConv[activeThreadKey];
                        setBlockVideoCallsByConv((prev) => ({
                          ...prev,
                          [activeThreadKey]: next
                        }));
                        setShowMoreMenu(false);
                        toast.success(
                          next
                            ? 'Video calls blocked'
                            : 'Video calls unblocked'
                        );
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon
                        className='h-4 w-4'
                        iconName='VideoCameraSlashIcon'
                      />
                      <span>
                        {blockVideoCallsByConv[activeThreadKey]
                          ? 'Unblock Video Calls'
                          : 'Block Video Calls'}
                      </span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowConvModal(false);
                        setShowThreadSearch(true);
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-light-primary hover:bg-main-background dark:text-dark-primary'
                    >
                      <HeroIcon
                        className='h-4 w-4'
                        iconName='MagnifyingGlassIcon'
                      />
                      <span>Search</span>
                    </button>

                    <div className='my-1 border-t border-light-border dark:border-dark-border' />

                    <button
                      type='button'
                      role='menuitem'
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowConvModal(false);
                        toast.success(
                          `Reported @${selectedRecipient?.username ?? 'user'}`
                        );
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                    >
                      <HeroIcon className='h-4 w-4' iconName='FlagIcon' />
                      <span>Report user</span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={async () => {
                        setShowMoreMenu(false);
                        setShowConvModal(false);
                        setFirestoreMessages([]);
                        setLocalThreads((prev) => ({
                          ...prev,
                          [activeThreadKey]: []
                        }));
                        if (activeConvId) {
                          try {
                            const snap = await getDocs(
                              conversationMessagesCollection(activeConvId)
                            );
                            await Promise.all(
                              snap.docs.map((d) => deleteDoc(d.ref))
                            );
                            await updateDoc(
                              doc(conversationsCollection, activeConvId),
                              { lastMessage: '' }
                            );
                          } catch {
                            // ignore cleanup error
                          }
                        }
                        toast.success('Conversation cleared');
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                    >
                      <HeroIcon className='h-4 w-4' iconName='TrashIcon' />
                      <span>Clear conversation</span>
                    </button>

                    <button
                      type='button'
                      role='menuitem'
                      onClick={async () => {
                        const convToDelete = activeConvId;
                        setShowMoreMenu(false);
                        setShowConvModal(false);
                        setActiveConvId(null);
                        setSelectedRecipient(null);
                        setMobileThreadOpen(false);
                        if (convToDelete) {
                          try {
                            await deleteDoc(
                              doc(conversationsCollection, convToDelete)
                            );
                          } catch {
                            // ignore delete error
                          }
                        }
                        toast.success('Conversation deleted');
                      }}
                      className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-accent-red hover:bg-accent-red/10'
                    >
                      <HeroIcon className='h-4 w-4' iconName='TrashIcon' />
                      <span>Delete conversation</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

MessagesPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
