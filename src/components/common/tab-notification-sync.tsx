import { useEffect } from 'react';
import { useAuth } from '@lib/context/auth-context';
import { useNotifications } from '@lib/hooks/useNotifications';
import { useUnreadMessages } from '@lib/hooks/useUnreadMessages';

const BADGE_FAVICON_DATA_URI =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
      <rect width="64" height="64" rx="16" fill="#D98408"/>
      <path d="M20 22L32 45L44 22" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 17C27.5 13 36.5 13 42 17" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round"/>
      <circle cx="52" cy="12" r="11" fill="#EF4444" stroke="#FFFFFF" stroke-width="3"/>
    </svg>`
  );

function setFavicon(hasUnread: boolean): void {
  if (typeof document === 'undefined') return;
  const href = hasUnread ? BADGE_FAVICON_DATA_URI : '/favicon.svg';
  const icons = document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]');
  if (icons.length === 0) {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = href;
    document.head.appendChild(link);
    return;
  }
  icons.forEach((link) => {
    if (link.href !== href) link.href = href;
  });
}

function broadcastUnreadTotal(total: number): void {
  if (typeof window === 'undefined') return;
  (window as { __villaUnreadTotal?: number }).__villaUnreadTotal = total;
  window.dispatchEvent(
    new CustomEvent<number>('villa-unread-total', { detail: total })
  );
}

function ActiveTabNotificationSync(): null {
  const { unreadCount } = useNotifications();
  const unreadMessages = useUnreadMessages();
  const totalUnread = unreadCount + unreadMessages;

  useEffect(() => {
    broadcastUnreadTotal(totalUnread);
    setFavicon(totalUnread > 0);
  }, [totalUnread]);

  useEffect(() => {
    return () => {
      broadcastUnreadTotal(0);
      setFavicon(false);
    };
  }, []);

  return null;
}

export function TabNotificationSync(): JSX.Element | null {
  const { user } = useAuth();
  if (!user?.id) return null;
  return <ActiveTabNotificationSync />;
}
