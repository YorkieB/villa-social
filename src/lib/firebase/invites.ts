import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { db } from './app';
import type { Timestamp } from 'firebase/firestore';

export type InviteCode = {
  code: string;
  createdBy: string;
  createdByUsername: string;
  createdAt: Timestamp | null;
  maxUses: number; // 0 = unlimited
  uses: number;
  active: boolean;
  note?: string;
};

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomSegment(length: number): string {
  let out = '';
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += ALPHABET[bytes[i] % ALPHABET.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

export function generateInviteCodeString(): string {
  return `VILLA-${randomSegment(4)}-${randomSegment(4)}`;
}

export const invitesCollection = collection(db, 'invites');

export async function createInviteCode(params: {
  userId: string;
  username: string;
  maxUses?: number;
  note?: string;
}): Promise<InviteCode> {
  const code = generateInviteCodeString();
  const maxUses = Math.max(0, params.maxUses ?? 1);
  const note = params.note?.trim() || '';

  const payload = {
    code,
    createdBy: params.userId,
    createdByUsername: params.username,
    createdAt: serverTimestamp(),
    maxUses,
    uses: 0,
    active: true,
    ...(note ? { note } : {})
  };

  await setDoc(doc(invitesCollection, code), payload);

  return {
    code,
    createdBy: params.userId,
    createdByUsername: params.username,
    createdAt: null,
    maxUses,
    uses: 0,
    active: true,
    ...(note ? { note } : {})
  };
}

export async function listInviteCodes(): Promise<InviteCode[]> {
  const q = query(invitesCollection, orderBy('createdAt', 'desc'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as InviteCode);
}

export async function setInviteCodeActive(
  code: string,
  active: boolean
): Promise<void> {
  await updateDoc(doc(invitesCollection, code.trim().toUpperCase()), {
    active
  });
}

export async function deleteInviteCode(code: string): Promise<void> {
  await deleteDoc(doc(invitesCollection, code.trim().toUpperCase()));
}

export async function validateInviteCode(
  rawCode: string
): Promise<{ ok: boolean; reason?: string }> {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, reason: 'An invite code is required.' };
  }

  try {
    const snap = await getDoc(doc(invitesCollection, normalized));
    if (!snap.exists()) {
      return { ok: false, reason: 'Invalid invite code.' };
    }
    const data = snap.data() as InviteCode;
    if (!data.active) {
      return { ok: false, reason: 'This invite code has been paused or revoked.' };
    }
    if (data.maxUses > 0 && data.uses >= data.maxUses) {
      return {
        ok: false,
        reason: 'This invite code has reached its maximum number of uses.'
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Could not verify invite code right now.' };
  }
}

export async function redeemInviteCode(rawCode: string): Promise<void> {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return;
  try {
    const ref = doc(invitesCollection, normalized);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { uses: increment(1) });
    }
  } catch {
    // Non-fatal if env-only code or offline
  }
}
