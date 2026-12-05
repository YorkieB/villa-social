import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { usersCollection } from '@lib/firebase/collections';
import { Modal } from '@components/modal/modal';
import { HeroIcon } from '@components/ui/hero-icon';
import {
  calculateAgeFromDob,
  loadAgeSafetyState,
  saveAgeSafetyState
} from '@lib/safety/age-safety';
import type { AgeSafetyState } from '@lib/safety/age-safety';

type AgeCheckModalProps = {
  open: boolean;
  closeModal: () => void;
  purpose?: 'view' | 'post';
  onVerified?: (state: AgeSafetyState) => void;
};

export function AgeCheckModal({
  open,
  closeModal,
  purpose = 'post',
  onVerified
}: AgeCheckModalProps): JSX.Element {
  const { user } = useAuth();
  const [dob, setDob] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const persistAgeToProfile = (next: AgeSafetyState): void => {
    if (!user?.id) return;
    void updateDoc(doc(usersCollection, user.id), {
      ageGroup: next.ageGroup,
      ageVerified: next.ageVerified,
      ...(next.ageCheckMethod ? { ageCheckMethod: next.ageCheckMethod } : {}),
      ...(next.ageGroup === 'under_18' ? { isPrivate: true } : {})
    }).catch(() => undefined);
  };

  const handleDobVerify = (e: React.FormEvent): void => {
    e.preventDefault();
    const age = calculateAgeFromDob(dob);
    if (age === null || age < 0 || age > 120) {
      toast.error('Please enter a valid date of birth.');
      return;
    }
    const current = loadAgeSafetyState();
    if (age < 18) {
      const next = saveAgeSafetyState({
        ...current,
        ageGroup: 'under_18',
        ageVerified: true,
        ageCheckMethod: 'dob_declared',
        hideSensitiveForAdults: true
      });
      persistAgeToProfile(next);
      toast.success('Under-18 Safe Mode enabled.');
      onVerified?.(next);
      closeModal();
      return;
    }
    if (!confirmed) {
      toast.error('Please confirm you are 18 or older.');
      return;
    }
    const next = saveAgeSafetyState({
      ...current,
      ageGroup: 'adult',
      ageVerified: true,
      ageCheckMethod: 'dob_declared'
    });
    persistAgeToProfile(next);
    toast.success('Age verified (18+). Explicit creator & viewer controls unlocked.');
    onVerified?.(next);
    closeModal();
  };

  const handleProviderHook = (): void => {
    const current = loadAgeSafetyState();
    const next = saveAgeSafetyState({
      ...current,
      ageGroup: 'adult',
      ageVerified: true,
      ageCheckMethod: 'provider_verified'
    });
    persistAgeToProfile(next);
    toast.success('Verified via Age-Assurance Provider hook (18+).');
    onVerified?.(next);
    closeModal();
  };

  const handleUnder18SafeMode = (): void => {
    const current = loadAgeSafetyState();
    const next = saveAgeSafetyState({
      ...current,
      ageGroup: 'under_18',
      ageVerified: true,
      ageCheckMethod: 'dob_declared',
      hideSensitiveForAdults: true
    });
    persistAgeToProfile(next);
    toast.success('Under-18 Safe Mode enabled.');
    onVerified?.(next);
    closeModal();
  };

  return (
    <Modal
      modalClassName='max-w-md bg-main-sidebar-background w-full p-6 rounded-2xl border border-light-border dark:border-dark-border'
      open={open}
      closeModal={closeModal}
    >
      <div className='flex flex-col gap-4'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2 text-base font-extrabold text-light-primary dark:text-dark-primary'>
            <HeroIcon
              className='h-5 w-5 text-main-accent'
              iconName='ShieldCheckIcon'
            />
            Age Check Required (18+)
          </div>
          <button
            type='button'
            onClick={closeModal}
            className='text-xs font-bold text-light-secondary hover:text-light-primary'
          >
            Close
          </button>
        </div>

        <p className='text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
          {purpose === 'post'
            ? 'To protect under-18 members, only age-verified adults can post Explicit or 18+ Mature content on Villa Social.'
            : 'To protect under-18 members, you must confirm you are 18+ to view shielded adult or explicit content.'}
        </p>

        <form onSubmit={handleDobVerify} className='flex flex-col gap-3'>
          <div>
            <label className='mb-1 block text-xs font-bold'>
              Date of birth
            </label>
            <input
              type='date'
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className='w-full rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>

          <label className='flex cursor-pointer items-center gap-2 text-xs font-semibold'>
            <input
              type='checkbox'
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className='h-4 w-4 accent-main-accent'
            />
            I confirm that I am 18 years of age or older.
          </label>

          <button
            type='submit'
            className='rounded-full bg-main-accent px-4 py-2 text-xs font-bold text-white hover:brightness-95'
          >
            Verify Date of Birth
          </button>
        </form>

        <div className='flex flex-col gap-2 border-t border-light-border pt-3 dark:border-dark-border'>
          <button
            type='button'
            onClick={handleUnder18SafeMode}
            className='rounded-full border border-light-border px-4 py-2 text-xs font-bold text-light-secondary hover:border-main-accent/40 dark:border-dark-border'
          >
            I am under 18 — Keep Strict Safe Mode
          </button>
        </div>
      </div>
    </Modal>
  );
}
