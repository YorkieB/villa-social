import { useEffect, useState } from 'react';
import { onSnapshot, query, where } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { conversationsCollection } from '@lib/firebase/collections';

export function useUnreadMessages(): number {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.id || process.env.NEXT_PUBLIC_API_KEY === 'demo-api-key') {
      setUnreadCount(0);
      return;
    }

    const q = query(
      conversationsCollection,
      where('participants', 'array-contains', user.id)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        let total = 0;
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const count = data.unreadCount?.[user.id] ?? 0;
          if (typeof count === 'number' && count > 0) {
            total += count;
          }
        }
        setUnreadCount(total);
      },
      () => {
        setUnreadCount(0);
      }
    );

    return () => unsub();
  }, [user?.id]);

  return unreadCount;
}
