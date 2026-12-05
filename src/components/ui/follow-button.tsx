import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { useModal } from '@lib/hooks/useModal';
import { manageFollow } from '@lib/firebase/utils';
import { preventBubbling } from '@lib/utils';
import { Modal } from '@components/modal/modal';
import { ActionModal } from '@components/modal/action-modal';
import { Button } from '@components/ui/button';
import { HeroIcon } from '@components/ui/hero-icon';

type FollowButtonProps = {
  userTargetId: string;
  userTargetUsername: string;
};

export function FollowButton({
  userTargetId,
  userTargetUsername
}: FollowButtonProps): JSX.Element | null {
  const { user } = useAuth();
  const { open, openModal, closeModal } = useModal();

  if (user?.id === userTargetId) return null;

  const { id: userId, following } = user ?? {};

  const handleFollow = async (): Promise<void> => {
    try {
      await manageFollow('follow', userId as string, userTargetId);
    } catch {
      toast.error('Could not connect right now. Please try again.');
    }
  };

  const handleUnfollow = async (): Promise<void> => {
    try {
      await manageFollow('unfollow', userId as string, userTargetId);
      closeModal();
    } catch {
      toast.error('Could not disconnect right now. Please try again.');
    }
  };

  const userIsFollowed = !!following?.includes(userTargetId ?? '');

  return (
    <>
      <Modal
        modalClassName='flex flex-col gap-6 max-w-xs bg-main-background w-full p-8 rounded-2xl'
        open={open}
        closeModal={closeModal}
      >
        <ActionModal
          title={`Disconnect from @${userTargetUsername}?`}
          description='Their posts will no longer show up in your Connected feed. You can still view their profile anytime.'
          mainBtnLabel='Disconnect'
          action={handleUnfollow}
          closeModal={closeModal}
        />
      </Modal>
      {userIsFollowed ? (
        <Button
          className='group inline-flex shrink-0 items-center gap-1.5 self-center rounded-xl border border-light-border bg-main-background px-3 py-1.5 
                     text-xs font-bold text-light-primary transition-colors hover:border-accent-red hover:bg-accent-red/10 hover:text-accent-red
                     dark:border-dark-border dark:text-dark-primary'
          onClick={preventBubbling(openModal)}
        >
          <HeroIcon
            className='h-3.5 w-3.5 text-main-accent group-hover:hidden'
            iconName='CheckIcon'
          />
          <span className='group-hover:hidden'>Connected</span>
          <span className='hidden group-hover:inline'>Disconnect</span>
        </Button>
      ) : (
        <Button
          className='inline-flex shrink-0 items-center gap-1.5 self-center rounded-xl border border-main-accent/40 bg-main-accent/10 px-3 py-1.5 text-xs font-extrabold 
                     text-main-accent transition-colors hover:bg-main-accent hover:text-white focus-visible:bg-main-accent focus-visible:text-white'
          onClick={preventBubbling(handleFollow)}
        >
          <HeroIcon className='h-3.5 w-3.5' iconName='UserPlusIcon' />
          <span>Connect</span>
        </Button>
      )}
    </>
  );
}
