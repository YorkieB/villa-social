import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { doc, getDocs, limit, query, updateDoc } from 'firebase/firestore';
import { toast, Toaster } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { usersCollection } from '@lib/firebase/collections';
import {
  checkUsernameAvailability,
  updateUsername
} from '@lib/firebase/utils';
import { validateSignupIdentity } from '@lib/safety/signup-guard';
import {
  loadAgeSafetyState,
  saveAgeSafetyState
} from '@lib/safety/age-safety';
import {
  loadFeedPreferences,
  saveFeedPreferences
} from '@lib/algorithm/ethical-feed';
import { INTEREST_TOPIC_CATEGORIES } from '@lib/types/algorithm';
import { ProtectedLayout } from '@components/layout/common-layout';
import { SEO } from '@components/common/seo';
import { VillaLogo } from '@components/ui/villa-logo';
import { HeroIcon } from '@components/ui/hero-icon';
import { FollowButton } from '@components/ui/follow-button';
import { FALLBACK_SUGGESTIONS } from '@components/aside/suggestions';
import type { ReactElement, ReactNode } from 'react';
import type { User } from '@lib/types/user';

export default function OnboardingPage(): JSX.Element {
  const { user, signOut } = useAuth();
  const currentUser = user as User;
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [dob, setDob] = useState('');
  const [bio, setBio] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [savingStep1, setSavingStep1] = useState(false);

  const [yotiLoading, setYotiLoading] = useState(false);
  const [yotiVerified, setYotiVerified] = useState(false);

  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [peopleSearch, setPeopleSearch] = useState('');
  const [directoryUsers, setDirectoryUsers] = useState<User[]>([]);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name || '');
    setUsername(currentUser.username || '');
    setBio(currentUser.bio || '');
    setYotiVerified(Boolean(currentUser.identityVerified));
    setSelectedTopics(loadFeedPreferences().boostTopics ?? []);
    getDocs(query(usersCollection, limit(30)))
      .then((snap) => {
        const list = snap.docs
          .map((d) => d.data())
          .filter((u) => u.id !== currentUser.id);
        setDirectoryUsers(list);
      })
      .catch(() => undefined);
  }, [currentUser?.id]);

  const computeAge = (dateStr: string): number | null => {
    if (!dateStr) return null;
    const birth = new Date(dateStr);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age -= 1;
    }
    return age;
  };

  const handleSaveProfileStep = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!currentUser) return;
    setUsernameError(null);

    const cleanName = name.trim().slice(0, 40);
    const cleanHandle = username.trim().toLowerCase();

    const age = computeAge(dob);
    if (age === null) {
      setUsernameError('Please enter your date of birth.');
      return;
    }
    if (age < 16) {
      setSavingStep1(true);
      setUsernameError(
        'You must be at least 16 years old to join Villa Social. Signing out...'
      );
      toast.error(
        'Accounts under 16 are not permitted on Villa Social. Signing out.'
      );
      await updateDoc(doc(usersCollection, currentUser.id), {
        underageLocked: true
      }).catch(() => undefined);
      setTimeout(() => {
        void signOut();
      }, 1500);
      return;
    }

    const check = validateSignupIdentity(cleanName, cleanHandle);
    if (!check.ok) {
      setUsernameError(check.reason ?? 'Invalid name or username.');
      return;
    }

    const cleanBio = bio.trim();
    if (
      cleanBio &&
      /(\bhook\s*ups?\b|\bnsfw\b|\bonlyfans\b|\bescort\b|\bsugar\s*daddy\b|https?:\/\/)/i.test(
        cleanBio
      )
    ) {
      setUsernameError(
        'Your bio cannot contain external links or adult solicitation.'
      );
      return;
    }

    const ageGroup: 'under_18' | 'adult' = age >= 18 ? 'adult' : 'under_18';

    setSavingStep1(true);
    try {
      if (cleanHandle !== currentUser.username) {
        const available = await checkUsernameAvailability(cleanHandle);
        if (!available) {
          setUsernameError(`@${cleanHandle} is already taken.`);
          return;
        }
        await updateUsername(currentUser.id, cleanHandle);
      }

      const currentAge = loadAgeSafetyState();
      saveAgeSafetyState({
        ...currentAge,
        ageGroup,
        ageVerified: true,
        ageCheckMethod: 'dob_declared',
        ...(ageGroup === 'under_18' ? { hideSensitiveForAdults: true } : {})
      });

      // ICO Children's Code: apply high-privacy defaults for users aged 16–17
      if (ageGroup === 'under_18' && typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('villa_settings_v1');
          const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
          localStorage.setItem(
            'villa_settings_v1',
            JSON.stringify({
              ...parsed,
              dmPolicy: 'following',
              mentionPolicy: 'following',
              discoverableByEmail: false,
              hideSensitiveMedia: true,
              readReceipts: false
            })
          );
        } catch {
          // ignore storage errors
        }
        toast.success('High-privacy defaults enabled for your 16–17 account.');
      }

      await updateDoc(doc(usersCollection, currentUser.id), {
        name: cleanName,
        bio: bio.trim() || null,
        ageGroup,
        ageVerified: true,
        ageCheckMethod: 'dob_declared',
        ...(ageGroup === 'under_18' ? { isPrivate: true } : {})
      });

      setStep(2);
    } catch {
      toast.error('Could not save your profile. Please try again.');
    } finally {
      setSavingStep1(false);
    }
  };

  const finalizeYotiSuccess = async (): Promise<void> => {
    if (!currentUser) return;
    setYotiVerified(true);
    const currentAge = loadAgeSafetyState();
    saveAgeSafetyState({
      ...currentAge,
      ageGroup: 'adult',
      ageVerified: true,
      ageCheckMethod: 'provider_verified'
    });
    await updateDoc(doc(usersCollection, currentUser.id), {
      trustTier: 'trusted',
      identityVerified: true,
      identityProvider: 'yoti',
      ageGroup: 'adult',
      ageVerified: true,
      ageCheckMethod: 'provider_verified'
    }).catch(() => undefined);
    toast.success('Identity verified with Yoti!');
    setStep(3);
  };

  useEffect(() => {
    if (!currentUser || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const yotiStatus = params.get('yoti_status');
    const savedSession = sessionStorage.getItem('villa_yoti_session_id');
    if (yotiStatus === 'success' && savedSession) {
      setStep(2);
      setYotiLoading(true);
      fetch('/api/auth/yoti-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          action: 'check_status',
          sessionId: savedSession
        })
      })
        .then((r) => r.json())
        .then(async (json: { ok?: boolean; verified?: boolean }) => {
          sessionStorage.removeItem('villa_yoti_session_id');
          if (json.ok && json.verified) {
            await finalizeYotiSuccess();
          } else {
            toast.error('Yoti verification is still pending or incomplete.');
          }
        })
        .catch(() => toast.error('Could not confirm Yoti verification.'))
        .finally(() => setYotiLoading(false));
    } else if (yotiStatus === 'error') {
      setStep(2);
      toast.error('Yoti verification was cancelled or failed.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleYotiVerify = async (): Promise<void> => {
    if (!currentUser) return;
    setYotiLoading(true);
    try {
      const createRes = await fetch('/api/auth/yoti-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          action: 'create_session',
          returnUrl: `${window.location.origin}/onboarding`
        })
      });
      const createJson = (await createRes.json()) as {
        ok?: boolean;
        mode?: 'live' | 'sandbox';
        sessionId?: string;
        redirectUrl?: string;
        error?: string;
      };

      if (createJson.ok && createJson.mode === 'live' && createJson.redirectUrl) {
        if (createJson.sessionId) {
          sessionStorage.setItem('villa_yoti_session_id', createJson.sessionId);
        }
        window.location.href = createJson.redirectUrl;
        return;
      }

      const res = await fetch('/api/auth/yoti-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, action: 'verify' })
      });
      const json = (await res.json()) as { ok?: boolean; verified?: boolean };
      if (json.ok && json.verified) {
        await finalizeYotiSuccess();
      } else {
        toast.error(
          createJson.error ||
            'Verification did not complete. You can try again or continue with probation.'
        );
      }
    } catch {
      toast.error('Could not reach Yoti verification.');
    } finally {
      setYotiLoading(false);
    }
  };

  const handleFinish = async (): Promise<void> => {
    if (!currentUser) return;
    setFinishing(true);
    try {
      const currentPrefs = loadFeedPreferences();
      saveFeedPreferences({
        ...currentPrefs,
        boostTopics: selectedTopics
      });
      await updateDoc(doc(usersCollection, currentUser.id), {
        onboardingCompleted: true
      });
      await router.replace('/home');
    } catch {
      toast.error('Could not complete setup. Please try again.');
      setFinishing(false);
    }
  };

  const toggleTopic = (topic: string): void => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  return (
    <main className='flex min-h-screen flex-col items-center justify-center bg-main-background px-4 py-10 text-light-primary dark:text-dark-primary'>
      <SEO title='Welcome / Villa Social' />
      <Toaster position='bottom-center' />

      <div className='w-full max-w-lg rounded-3xl border border-light-border bg-main-sidebar-background p-6 shadow-xl dark:border-dark-border sm:p-8'>
        {/* Header */}
        <div className='mb-6 flex items-center justify-between'>
          <div className='flex items-center gap-2.5'>
            <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-main-accent text-white'>
              <VillaLogo size={20} className='text-white' />
            </span>
            <div>
              <p className='text-sm font-extrabold'>Welcome to Villa Social</p>
              <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                Step {step} of 3
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={() => void signOut()}
            className='text-xs font-semibold text-light-secondary hover:text-main-accent dark:text-dark-secondary'
          >
            Sign out
          </button>
        </div>

        {/* Progress Bar */}
        <div className='mb-6 grid grid-cols-3 gap-2'>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                step >= n
                  ? 'bg-main-accent'
                  : 'bg-light-border dark:bg-dark-border'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Handle & Profile */}
        {step === 1 && (
          <form
            onSubmit={(e) => void handleSaveProfileStep(e)}
            className='flex flex-col gap-4'
          >
            <div>
              <h1 className='text-xl font-extrabold'>Set up your profile</h1>
              <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                Choose your display name and unique @username.
              </p>
            </div>

            {usernameError && (
              <div
                role='alert'
                className='rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500'
              >
                {usernameError}
              </div>
            )}

            <div className='flex flex-col gap-1'>
              <div className='flex items-center justify-between'>
                <label htmlFor='onboard-name' className='text-xs font-bold'>
                  Display name
                </label>
                <span className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                  {name.length}/40
                </span>
              </div>
              <input
                id='onboard-name'
                type='text'
                required
                minLength={2}
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className='rounded-xl border border-light-border bg-main-background px-3.5 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
              />
            </div>

            <div className='flex flex-col gap-1'>
              <label htmlFor='onboard-username' className='text-xs font-bold'>
                Username
              </label>
              <div className='relative flex items-center'>
                <span className='absolute left-3.5 text-sm font-bold text-light-secondary dark:text-dark-secondary'>
                  @
                </span>
                <input
                  id='onboard-username'
                  type='text'
                  required
                  minLength={3}
                  maxLength={20}
                  value={username}
                  onChange={(e) => {
                    setUsernameError(null);
                    setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''));
                  }}
                  className='w-full rounded-xl border border-light-border bg-main-background py-2 pl-8 pr-3.5 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                />
              </div>
              <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                3–20 characters: letters, numbers, or underscores.
              </p>
            </div>

            <div className='flex flex-col gap-1'>
              <label htmlFor='onboard-dob' className='text-xs font-bold'>
                Date of birth
              </label>
              <input
                id='onboard-dob'
                type='date'
                required
                max={new Date().toISOString().split('T')[0]}
                value={dob}
                onChange={(e) => {
                  setUsernameError(null);
                  setDob(e.target.value);
                }}
                className='rounded-xl border border-light-border bg-main-background px-3.5 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
              />
              <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                You must be 13+ to join (18+ for mature-rated posts). Not shown
                publicly.
              </p>
            </div>

            <div className='flex flex-col gap-1'>
              <div className='flex items-center justify-between'>
                <label htmlFor='onboard-bio' className='text-xs font-bold'>
                  Bio <span className='font-normal text-light-secondary'>(optional)</span>
                </label>
                <span className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                  {bio.length}/160
                </span>
              </div>
              <textarea
                id='onboard-bio'
                rows={2}
                maxLength={160}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder='Tell people a little about yourself...'
                className='resize-none rounded-xl border border-light-border bg-main-background px-3.5 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
              />
            </div>

            <button
              type='submit'
              disabled={savingStep1}
              className='mt-2 w-full rounded-xl bg-main-accent py-2.5 text-sm font-extrabold text-white transition hover:brightness-105 disabled:opacity-50'
            >
              {savingStep1 ? 'Saving...' : 'Continue'}
            </button>
          </form>
        )}

        {/* Step 2: ID Verification (Yoti) */}
        {step === 2 && (
          <div className='flex flex-col gap-4'>
            <div>
              <h1 className='text-xl font-extrabold'>
                Identity &amp; Safety Verification
              </h1>
              <p className='mt-1 text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
                To keep Villa Social free of bots and scammers, new accounts
                start in a <strong>7-day probation</strong> unless verified.
              </p>
            </div>

            <div className='rounded-2xl border border-main-accent/30 bg-main-accent/10 p-4'>
              <div className='flex items-start gap-3'>
                <HeroIcon
                  className='mt-0.5 h-5 w-5 shrink-0 text-main-accent'
                  iconName='ShieldCheckIcon'
                />
                <div className='text-xs leading-relaxed'>
                  <p className='font-extrabold text-light-primary dark:text-dark-primary'>
                    Optional Yoti ID Check
                  </p>
                  <p className='mt-1 text-light-secondary dark:text-dark-secondary'>
                    Verify once with Yoti to skip 7-day probation, unlock full
                    messaging/links immediately, and confirm 18+ access.{' '}
                    <strong>Zero ID photos are stored on Villa Social.</strong>
                  </p>
                </div>
              </div>
            </div>

            {yotiVerified ? (
              <div className='flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-600 dark:text-emerald-300'>
                <span>✓ Identity verified with Yoti (Trusted tier)</span>
                <button
                  type='button'
                  onClick={() => setStep(3)}
                  className='rounded-full bg-main-accent px-4 py-1 text-white'
                >
                  Next
                </button>
              </div>
            ) : (
              <div className='flex flex-col gap-2.5 pt-1'>
                <button
                  type='button'
                  disabled={yotiLoading}
                  onClick={() => void handleYotiVerify()}
                  className='w-full rounded-xl bg-main-accent py-2.5 text-sm font-extrabold text-white transition hover:brightness-105 disabled:opacity-50'
                >
                  {yotiLoading ? 'Verifying with Yoti...' : 'Verify with Yoti'}
                </button>
                <button
                  type='button'
                  disabled={yotiLoading}
                  onClick={() => setStep(3)}
                  className='w-full rounded-xl border border-light-border py-2.5 text-xs font-bold text-light-secondary transition hover:border-main-accent hover:text-main-accent dark:border-dark-border dark:text-dark-secondary'
                >
                  Continue with 7-day probation (verify later in Settings)
                </button>
              </div>
            )}

            <button
              type='button'
              onClick={() => setStep(1)}
              className='self-start text-xs font-semibold text-light-secondary hover:underline dark:text-dark-secondary'
            >
              &larr; Back
            </button>
          </div>
        )}

        {/* Step 3: Interests & Suggested Accounts */}
        {step === 3 && (
          <div className='flex flex-col gap-5'>
            <div>
              <h1 className='text-xl font-extrabold'>
                Personalize your feed
              </h1>
              <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                Pick topics you care about and connect with a couple of accounts.
              </p>
            </div>

            <div>
              <p className='mb-2 text-xs font-bold'>Topics &amp; Interests</p>
              <div className='flex max-h-52 flex-col gap-3 overflow-y-auto pr-1'>
                {INTEREST_TOPIC_CATEGORIES.map((group) => (
                  <div key={group.category}>
                    <p className='mb-1.5 text-[11px] font-bold text-light-secondary dark:text-dark-secondary'>
                      {group.category}
                    </p>
                    <div className='flex flex-wrap gap-1.5'>
                      {group.topics.map((topic) => {
                        const active = selectedTopics.includes(topic);
                        return (
                          <button
                            key={topic}
                            type='button'
                            onClick={() => toggleTopic(topic)}
                            className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                              active
                                ? 'border-main-accent bg-main-accent text-white'
                                : 'border-light-border bg-main-background text-light-secondary hover:border-main-accent/50 dark:border-dark-border dark:text-dark-secondary'
                            }`}
                          >
                            {active ? `✓ ${topic}` : `+ ${topic}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className='mb-2 text-xs font-bold'>Who to connect</p>
              <input
                type='text'
                value={peopleSearch}
                onChange={(e) => setPeopleSearch(e.target.value)}
                placeholder='Search people by name or @username...'
                aria-label='Search people by name or username'
                className='mb-2.5 w-full rounded-xl border border-light-border bg-main-background px-3.5 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
              />
              <div className='flex max-h-56 flex-col gap-2 overflow-y-auto'>
                {(() => {
                  const combined = [
                    ...directoryUsers,
                    ...FALLBACK_SUGGESTIONS.filter(
                      (f) =>
                        f.id !== currentUser?.id &&
                        !directoryUsers.some((u) => u.id === f.id)
                    )
                  ];
                  const q = peopleSearch.trim().toLowerCase();
                  const filtered = q
                    ? combined.filter(
                        (u) =>
                          u.name.toLowerCase().includes(q) ||
                          u.username.toLowerCase().includes(q)
                      )
                    : combined.slice(0, 4);

                  if (filtered.length === 0) {
                    return (
                      <p className='py-4 text-center text-xs text-light-secondary dark:text-dark-secondary'>
                        No matching people found.
                      </p>
                    );
                  }

                  return filtered.map((s) => (
                    <div
                      key={s.id}
                      className='flex items-center justify-between gap-3 rounded-xl border border-light-border bg-main-background p-3 dark:border-dark-border'
                    >
                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-xs font-extrabold'>
                          {s.name}
                        </p>
                        <p className='truncate text-[11px] text-light-secondary dark:text-dark-secondary'>
                          @{s.username}
                          {s.bio ? ` · ${s.bio}` : ''}
                        </p>
                      </div>
                      <FollowButton
                        userTargetId={s.id}
                        userTargetUsername={s.username}
                      />
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div className='flex items-center justify-between gap-3 pt-1'>
              <button
                type='button'
                onClick={() => setStep(2)}
                className='text-xs font-semibold text-light-secondary hover:underline dark:text-dark-secondary'
              >
                &larr; Back
              </button>
              <button
                type='button'
                disabled={finishing}
                onClick={() => void handleFinish()}
                className='flex-1 rounded-xl bg-main-accent py-2.5 text-sm font-extrabold text-white transition hover:brightness-105 disabled:opacity-50'
              >
                {finishing ? 'Entering Villa Lounge...' : 'Finish & Enter Villa Lounge'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

OnboardingPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>{page}</ProtectedLayout>
);
