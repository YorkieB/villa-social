import { useRouter } from 'next/router';
import { UserAvatar } from '@components/user/user-avatar';
import { FollowButton } from '@components/ui/follow-button';
import { UserTooltip } from './user-tooltip';
import { UserName } from './user-name';
import { UserFollowing } from './user-following';
import { UserUsername } from './user-username';
import type { User } from '@lib/types/user';

type UserCardProps = User & {
  modal?: boolean;
  follow?: boolean;
};

export function UserCard(user: UserCardProps): JSX.Element {
  const { id, bio, name, modal, follow, username, verified, photoURL } = user;
  const router = useRouter();

  return (
    <div
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('a, button, input, textarea, [role="button"]')) {
          return;
        }
        if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
          return;
        }
        void router.push(`/user/${username}`);
      }}
      className='accent-tab hover-animation grid cursor-pointer grid-cols-[auto,1fr] gap-3 px-4
                 py-3 hover:bg-light-primary/5 dark:hover:bg-dark-primary/5'
    >
      <UserTooltip avatar {...user} modal={modal}>
        <UserAvatar src={photoURL} alt={name} username={username} />
      </UserTooltip>
      <div className='flex min-w-0 flex-col gap-1'>
        <div className='flex min-w-0 items-center justify-between gap-2'>
          <div className='flex min-w-0 flex-1 flex-col justify-center'>
            <UserTooltip {...user} modal={modal}>
              <UserName
                className='-mb-1 min-w-0'
                name={name}
                username={username}
                verified={verified}
              />
            </UserTooltip>
            <div className='flex min-w-0 items-center gap-1 text-light-secondary dark:text-dark-secondary'>
              <UserTooltip {...user} modal={modal}>
                <UserUsername username={username} disableLink />
              </UserTooltip>
              {follow && <UserFollowing userTargetId={id} />}
            </div>
          </div>
          <div className='shrink-0'>
            <FollowButton userTargetId={id} userTargetUsername={username} />
          </div>
        </div>
        {follow && bio && <p className='whitespace-normal'>{bio}</p>}
      </div>
    </div>
  );
}
