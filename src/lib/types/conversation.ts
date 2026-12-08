import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';
import type { User } from './user';

export type CallSignal = {
  id: string;
  callerId: string;
  callerName: string;
  callerPhotoURL: string;
  calleeId: string;
  type: 'voice' | 'video';
  status: 'ringing' | 'connected' | 'ended';
  offer?: { type: string; sdp: string };
  answer?: { type: string; sdp: string };
  callerCandidates?: RTCIceCandidateInit[];
  calleeCandidates?: RTCIceCandidateInit[];
  updatedAtMs: number;
};

export type Conversation = {
  id: string;
  participants: string[]; // UIDs
  isGroup?: boolean;
  groupName?: string;
  lastMessage: string | null;
  lastMessageAt: Timestamp | null;
  lastMessageBy: string | null;
  createdAt: Timestamp;
  unreadCount: Record<string, number>; // uid → count
  lastReadAt?: Record<string, number>; // uid → epoch ms
  typingAt?: Record<string, number>; // uid → epoch ms
  activeCall?: CallSignal | null;
};

export type ConversationWithUser = Conversation & { otherUser: User };

export const conversationConverter: FirestoreDataConverter<Conversation> = {
  toFirestore(conv) {
    return { ...conv };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);
    return { id, ...data } as Conversation;
  }
};
