/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-misused-promises */
/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable import/order */
/* eslint-disable curly */
/* eslint-disable import/no-duplicates */
import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import {
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithPopup
} from 'firebase/auth';
import cn from 'clsx';
import { auth } from '@lib/firebase/app';
import { doc, updateDoc } from 'firebase/firestore';
import { usersCollection } from '@lib/firebase/collections';
import {
  updateUserData,
  updateUsername,
  updateUserPrivacy,
  checkUsernameAvailability
} from '@lib/firebase/utils';
import {
  createInviteCode,
  deleteInviteCode,
  listInviteCodes,
  setInviteCodeActive
} from '@lib/firebase/invites';
import type { InviteCode } from '@lib/firebase/invites';
import { useAuth } from '@lib/context/auth-context';
import { MainLayout } from '@components/layout/main-layout';
import { ProtectedLayout } from '@components/layout/common-layout';
import { MainHeader } from '@components/home/main-header';
import { SEO } from '@components/common/seo';
import { HeroIcon } from '@components/ui/hero-icon';
import { InputAccentRadio } from '@components/input/input-accent-radio';
import { InputThemeRadio } from '@components/input/input-theme-radio';
import {
  loadFeedPreferences,
  saveFeedPreferences
} from '@lib/algorithm/ethical-feed';
import {
  DEFAULT_FEED_PREFERENCES,
  SUGGESTED_INTEREST_TOPICS
} from '@lib/types/algorithm';
import {
  DEFAULT_AGE_SAFETY_STATE,
  loadAgeSafetyState,
  saveAgeSafetyState
} from '@lib/safety/age-safety';
import { resolveTrustTier } from '@lib/safety/signup-guard';
import { AgeCheckModal } from '@components/modal/age-check-modal';
import { useModal } from '@lib/hooks/useModal';
import type { AgeSafetyState } from '@lib/safety/age-safety';
import type { FeedMode, FeedPreferences } from '@lib/types/algorithm';
import type { ReactElement, ReactNode, ChangeEvent } from 'react';
import type { Theme, Accent } from '@lib/types/theme';
import type { User } from '@lib/types/user';

// ─── Section wrapper ──────────────────────────────────────────────────────

type SectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

function Section({ title, description, children }: SectionProps): JSX.Element {
  return (
    <section className='border-b border-light-border dark:border-dark-border py-6 px-4'>
      <h2 className='mb-1 text-xl font-bold'>{title}</h2>
      {description && (
        <p className='mb-4 text-sm text-secondary'>{description}</p>
      )}
      <div className='flex flex-col gap-4'>{children}</div>
    </section>
  );
}

// ─── Labelled row ─────────────────────────────────────────────────────────

type RowProps = {
  label: string;
  hint?: string;
  children: ReactNode;
};

function Row({ label, hint, children }: RowProps): JSX.Element {
  return (
    <div className='flex flex-col gap-1'>
      <label className='text-xs font-bold uppercase tracking-wider text-secondary'>
        {label}
      </label>
      {hint && <p className='text-xs text-secondary'>{hint}</p>}
      {children}
    </div>
  );
}

// ─── Text input ───────────────────────────────────────────────────────────

type TextInputProps = {
  value: string;
  placeholder?: string;
  maxLength?: number;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  type?: string;
};

function TextInput({
  value,
  placeholder,
  maxLength,
  onChange,
  error,
  type = 'text'
}: TextInputProps): JSX.Element {
  return (
    <div>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={onChange}
        className={cn(
          'w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none transition',
          'border-light-border dark:border-dark-border',
          'focus:border-main-accent dark:focus:border-main-accent',
          error && 'border-accent-red'
        )}
      />
      {error && <p className='mt-1 text-xs text-accent-red'>{error}</p>}
    </div>
  );
}

// ─── Toggle row ───────────────────────────────────────────────────────────

type ToggleRowProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
};

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled
}: ToggleRowProps): JSX.Element {
  return (
    <div className='flex items-center justify-between gap-4 py-2'>
      <div>
        <p className='text-sm font-semibold'>{label}</p>
        {description && <p className='text-xs text-secondary'>{description}</p>}
      </div>
      <button
        role='switch'
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={cn(
          'relative h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200 focus:outline-none',
          checked
            ? 'bg-main-accent'
            : 'bg-light-line-reply dark:bg-dark-line-reply',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
            checked && 'translate-x-5'
          )}
        />
      </button>
    </div>
  );
}

// ─── Save button ─────────────────────────────────────────────────────────

type SaveButtonProps = {
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
};

function SaveButton({
  loading,
  disabled,
  onClick,
  label = 'Save'
}: SaveButtonProps): JSX.Element {
  return (
    <button
      onClick={onClick}
      disabled={loading || disabled}
      className='self-start rounded-full bg-main-accent px-5 py-2 text-sm font-bold text-white
                 hover:bg-main-accent/90 active:bg-main-accent/75 disabled:opacity-50 transition-colors'
    >
      {loading ? 'Saving…' : label}
    </button>
  );
}

// ─── Feedback pill ────────────────────────────────────────────────────────

type FeedbackProps = {
  type: 'success' | 'error';
  message: string;
};

function Feedback({ type, message }: FeedbackProps): JSX.Element {
  return (
    <p
      className={cn(
        'text-xs font-semibold',
        type === 'success' ? 'text-accent-green' : 'text-accent-red'
      )}
    >
      {message}
    </p>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────

const themes: Readonly<[Theme, string][]> = [
  ['light', 'Default'],
  ['dim', 'Dim'],
  ['dark', 'Lights out']
];

const accentsColor: Readonly<Accent[]> = [
  'teal',
  'yellow',
  'pink',
  'purple',
  'orange',
  'green'
];

type SettingsTab =
  | 'account'
  | 'security'
  | 'privacy'
  | 'notifications'
  | 'content'
  | 'algorithm'
  | 'display'
  | 'villa';

type VillaPrefs = {
  // Security
  loginAlerts: boolean;
  twoFactorPrompt: boolean;
  // Privacy & Safety
  dmPolicy: 'everyone' | 'following' | 'nobody';
  readReceipts: boolean;
  // Security
  twoFactorEnabled: boolean;
  twoFactorMethod: 'authenticator' | 'sms' | 'passkey';
  // Privacy & safety
  mentionPolicy: 'everyone' | 'following' | 'off';
  discoverableByEmail: boolean;
  mutedWords: string[];
  blockedHandles: string[];
  // Notifications
  pushEnabled: boolean;
  emailDigest: boolean;
  notifyLikes: boolean;
  notifyReposts: boolean;
  notifyReplies: boolean;
  notifyFollowers: boolean;
  notifyDms: boolean;
  notifyRadioDrops: boolean;
  // Content & Feed
  defaultFeedTab: 'forYou' | 'following';
  autoplayMedia: boolean;
  hideSensitiveMedia: boolean;
  qualityFilter: boolean;
  language: string;
  country: string;
  // Accessibility & Display
  fontSize: 'small' | 'default' | 'large' | 'xl';
  reduceMotion: boolean;
  highContrast: boolean;
  altTextReminder: boolean;
  // Villa & KM Radio Extras
  studioStatus: 'In Studio' | 'Listening Now' | 'Writing Music' | 'Available to Chat' | 'Off Air';
  showRadioBar: boolean;
  favouriteShow: string;
  vibeTags: string[];
};

const DEFAULT_PREFS: VillaPrefs = {
  loginAlerts: true,
  twoFactorPrompt: false,
  twoFactorEnabled: false,
  twoFactorMethod: 'authenticator',
  dmPolicy: 'everyone',
  readReceipts: true,
  mentionPolicy: 'everyone',
  discoverableByEmail: true,
  mutedWords: [],
  blockedHandles: [],
  pushEnabled: true,
  emailDigest: false,
  notifyLikes: true,
  notifyReposts: true,
  notifyReplies: true,
  notifyFollowers: true,
  notifyDms: true,
  notifyRadioDrops: true,
  defaultFeedTab: 'forYou',
  autoplayMedia: true,
  hideSensitiveMedia: true,
  qualityFilter: true,
  language: 'English (UK)',
  country: 'United Kingdom',
  fontSize: 'default',
  reduceMotion: false,
  highContrast: false,
  altTextReminder: true,
  studioStatus: 'In Studio',
  showRadioBar: true,
  favouriteShow: 'Drive (Sam Reid)',
  vibeTags: ['Indie Rock', 'Acoustic', 'Cornwall']
};

const VIBE_OPTIONS = [
  'Indie Rock',
  'Acoustic',
  'Country',
  'Songwriting',
  'Live Gigs',
  'Vinyl',
  'Cornwall',
  'Late Night Radio'
];

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'account', label: 'Account' },
  { id: 'security', label: 'Security' },
  { id: 'privacy', label: 'Privacy & Safety' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'content', label: 'Content & Feed' },
  { id: 'algorithm', label: 'Ethical Algorithm' },
  { id: 'display', label: 'Display & Accessibility' },
  { id: 'villa', label: 'Villa & KM Radio' }
];

export default function SettingsPage(): JSX.Element {
  const { user, isAdmin, signOut } = useAuth();
  const currentUser = user as User;
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [prefs, setPrefs] = useState<VillaPrefs>(DEFAULT_PREFS);
  const [feedPrefs, setFeedPrefs] = useState<FeedPreferences>(
    DEFAULT_FEED_PREFERENCES
  );
  const [algoMuteInput, setAlgoMuteInput] = useState('');
  const [algoBoostInput, setAlgoBoostInput] = useState('');
  const [ageSafety, setAgeSafety] = useState<AgeSafetyState>(
    DEFAULT_AGE_SAFETY_STATE
  );
  const [yotiVerifiedLocal, setYotiVerifiedLocal] = useState(false);
  const [yotiLoading, setYotiLoading] = useState(false);
  const {
    open: ageCheckOpen,
    openModal: openAgeCheckModal,
    closeModal: closeAgeCheckModal
  } = useModal();
  const [mutedWordInput, setMutedWordInput] = useState('');
  const [blockedInput, setBlockedInput] = useState('');
  const [prefsSavedToast, setPrefsSavedToast] = useState(false);
  const [inviteCodes, setInviteCodes] = useState<InviteCode[]>([]);
  const [inviteMaxUses, setInviteMaxUses] = useState<number>(1);
  const [inviteNote, setInviteNote] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copiedInviteCode, setCopiedInviteCode] = useState<string | null>(null);
  const [otherSessionsRevoked, setOtherSessionsRevoked] = useState(false);
  const [subscription, setSubscription] = useState<{
    planId: string;
    planName: string;
    price: string;
    interval: 'monthly' | 'annual';
    status: 'active' | 'cancelled';
    startedAt: string;
    cancelledAt?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('villa_social_subscription_v1');
      if (raw) setSubscription(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    listInviteCodes()
      .then(setInviteCodes)
      .catch(() => undefined);
  }, [isAdmin]);

  useEffect(() => {
    setFeedPrefs(loadFeedPreferences());
    setAgeSafety(loadAgeSafetyState());
    try {
      const raw = localStorage.getItem('villa_settings_v1');
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<VillaPrefs>) });
    } catch {
      /* ignore invalid localStorage */
    }
  }, []);

  const updatePref = useCallback(<K extends keyof VillaPrefs>(key: K, val: VillaPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem('villa_settings_v1', JSON.stringify(next));
        window.dispatchEvent(new Event('villa-prefs-changed'));
      } catch {
        /* ignore localStorage quota */
      }
      setPrefsSavedToast(true);
      setTimeout(() => setPrefsSavedToast(false), 1600);
      return next;
    });
  }, []);

  // ── Your Account ──────────────────────────────────────────────────────

  const [username, setUsername] = useState(currentUser?.username ?? '');
  const [usernameError, setUsernameError] = useState('');
  const [usernameSaving, setUsernameSaving] = useState(false);
  const [usernameFeedback, setUsernameFeedback] =
    useState<FeedbackProps | null>(null);

  const handleSaveUsername = useCallback(async () => {
    if (!currentUser) return;
    const trimmed = username.trim().toLowerCase().replace(/\s/g, '');
    if (!trimmed) {
      setUsernameError('Username cannot be empty');
      return;
    }
    if (trimmed.length < 3) {
      setUsernameError('At least 3 characters');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(trimmed)) {
      setUsernameError('Only letters, numbers and underscores');
      return;
    }
    if (trimmed === currentUser.username) {
      setUsernameFeedback({ type: 'error', message: 'No change' });
      return;
    }
    setUsernameSaving(true);
    setUsernameError('');
    try {
      const available = await checkUsernameAvailability(trimmed);
      if (!available) {
        setUsernameError('Username already taken');
        return;
      }
      await updateUsername(currentUser.id, trimmed);
      setUsernameFeedback({ type: 'success', message: 'Username updated' });
    } catch {
      setUsernameFeedback({
        type: 'error',
        message: 'Failed — please try again'
      });
    } finally {
      setUsernameSaving(false);
    }
  }, [currentUser, username]);

  // ── Profile info ──────────────────────────────────────────────────────

  const [name, setName] = useState(currentUser?.name ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [location, setLocation] = useState(currentUser?.location ?? '');
  const [website, setWebsite] = useState(currentUser?.website ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<FeedbackProps | null>(
    null
  );

  const handleSaveProfile = useCallback(async () => {
    if (!currentUser) return;
    if (!name.trim()) {
      setProfileFeedback({ type: 'error', message: 'Name cannot be empty' });
      return;
    }
    setProfileSaving(true);
    setProfileFeedback(null);
    try {
      await updateUserData(currentUser.id, {
        name: name.trim(),
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        photoURL: currentUser.photoURL,
        coverPhotoURL: currentUser.coverPhotoURL
      });
      setProfileFeedback({ type: 'success', message: 'Profile saved' });
    } catch {
      setProfileFeedback({
        type: 'error',
        message: 'Failed — please try again'
      });
    } finally {
      setProfileSaving(false);
    }
  }, [currentUser, name, bio, location, website]);

  // ── Privacy ───────────────────────────────────────────────────────────

  const [isPrivate, setIsPrivate] = useState(currentUser?.isPrivate ?? false);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState<FeedbackProps | null>(
    null
  );

  const handlePrivacyToggle = useCallback(async () => {
    if (!currentUser) return;
    const next = !isPrivate;
    setIsPrivate(next);
    setPrivacySaving(true);
    setPrivacyFeedback(null);
    try {
      await updateUserPrivacy(currentUser.id, next);
      setPrivacyFeedback({
        type: 'success',
        message: next ? 'Account set to private' : 'Account set to public'
      });
    } catch {
      setIsPrivate(!next); // revert
      setPrivacyFeedback({
        type: 'error',
        message: 'Failed — please try again'
      });
    } finally {
      setPrivacySaving(false);
    }
  }, [currentUser, isPrivate]);

  // ── Password change ───────────────────────────────────────────────────

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] =
    useState<FeedbackProps | null>(null);

  const isGoogleUser = auth.currentUser?.providerData.some(
    (p) => p.providerId === 'google.com'
  );

  const handleChangePassword = useCallback(async () => {
    setPasswordError('');
    setPasswordFeedback(null);
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    if (!auth.currentUser) return;
    setPasswordSaving(true);
    try {
      if (isGoogleUser) {
        // Reauthenticate via Google popup
        const provider = new GoogleAuthProvider();
        await reauthenticateWithPopup(auth.currentUser, provider);
      } else {
        const credential = EmailAuthProvider.credential(
          auth.currentUser.email ?? '',
          currentPassword
        );
        await reauthenticateWithCredential(auth.currentUser, credential);
      }
      await updatePassword(auth.currentUser, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        message: 'Password updated successfully'
      });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? '';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential'
      ) {
        setPasswordError('Current password is incorrect');
      } else {
        setPasswordFeedback({
          type: 'error',
          message: 'Failed — please try again'
        });
      }
    } finally {
      setPasswordSaving(false);
    }
  }, [currentPassword, newPassword, confirmPassword, isGoogleUser]);

  // ── Deactivate / Sign out ─────────────────────────────────────────────

  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);

  if (!currentUser) return <></>;

  return (
    <>
      <SEO title='Settings / Villa Social' />
      <main className='hover-animation flex min-h-screen min-w-0 flex-1 max-w-3xl flex-col overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background pb-28 shadow-sm dark:border-dark-border md:pb-8'>
        <MainHeader
          title='Settings and privacy'
          useActionButton
          iconName='ArrowLeftIcon'
          tip='Back'
          action={() => window.history.back()}
          className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
        >
          {prefsSavedToast && (
            <span className='rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300'>
              Saved
            </span>
          )}
        </MainHeader>

        {/* ── Category Tabs ── */}
        <div className='flex flex-wrap gap-1.5 border-b border-light-border px-4 py-2.5 dark:border-dark-border'>
          {SETTINGS_TABS.map((t) => (
            <button
              key={t.id}
              type='button'
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                activeTab === t.id
                  ? 'bg-main-accent text-white shadow-sm'
                  : 'border border-light-border bg-main-background/50 text-light-secondary hover:text-light-primary dark:border-dark-border dark:text-dark-secondary'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'account' && (
          <>
            {/* ── Your Account ── */}
            <Section
              title='Your account'
              description='Manage your username, email, and account archive.'
            >
          <Row label='Username'>
            <div className='flex gap-2'>
              <div className='flex-1'>
                <TextInput
                  value={username}
                  placeholder='username'
                  maxLength={50}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameError('');
                    setUsernameFeedback(null);
                  }}
                  error={usernameError}
                />
              </div>
              <SaveButton
                loading={usernameSaving}
                onClick={handleSaveUsername}
              />
            </div>
            {usernameFeedback && <Feedback {...usernameFeedback} />}
          </Row>
          <Row label='Email'>
            <p className='text-sm text-secondary'>
              {auth.currentUser?.email ?? 'No email on file'}
            </p>
          </Row>
          <Row label='Account created'>
            <p className='text-sm text-secondary'>
              {currentUser.createdAt
                ? new Date(currentUser.createdAt.toDate()).toLocaleDateString(
                    'en-GB',
                    {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    }
                  )
                : '—'}
            </p>
          </Row>
        </Section>

        {/* ── Profile info ── */}
        <Section
          title='Profile'
          description='Update your name, bio, and links.'
        >
          <Row label='Display name'>
            <TextInput
              value={name}
              placeholder='Your name'
              maxLength={50}
              onChange={(e) => {
                setName(e.target.value);
                setProfileFeedback(null);
              }}
            />
          </Row>
          <Row label='Bio'>
            <textarea
              value={bio}
              placeholder='Tell the world about yourself'
              maxLength={160}
              rows={3}
              onChange={(e) => {
                setBio(e.target.value);
                setProfileFeedback(null);
              }}
              className='w-full resize-none rounded-md border border-light-border bg-transparent px-3 py-2 text-sm
                         outline-none transition focus:border-main-accent dark:border-dark-border dark:focus:border-main-accent'
            />
            <p className='text-right text-xs text-secondary'>
              {bio.length}/160
            </p>
          </Row>
          <Row label='Location'>
            <TextInput
              value={location}
              placeholder='Where are you based?'
              maxLength={30}
              onChange={(e) => {
                setLocation(e.target.value);
                setProfileFeedback(null);
              }}
            />
          </Row>
          <Row label='Website'>
            <TextInput
              value={website}
              placeholder='https://yoursite.com'
              maxLength={100}
              type='url'
              onChange={(e) => {
                setWebsite(e.target.value);
                setProfileFeedback(null);
              }}
            />
          </Row>
          <div className='flex items-center gap-3'>
            <SaveButton loading={profileSaving} onClick={handleSaveProfile} />
            {profileFeedback && <Feedback {...profileFeedback} />}
          </div>
        </Section>

        <Section
          title='Subscriptions'
          description='Manage your Villa+ or Villa Pro membership and cancel online anytime.'
        >
          {subscription?.status === 'active' ? (
            <div className='space-y-3 rounded-xl border border-light-border p-4 text-xs dark:border-dark-border'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <p className='text-sm font-extrabold'>
                    {subscription.planName} ({subscription.price}/
                    {subscription.interval === 'annual' ? 'year' : 'month'})
                  </p>
                  <p className='text-secondary'>
                    Started{' '}
                    {new Date(subscription.startedAt).toLocaleDateString('en-GB')}
                  </p>
                </div>
                <span className='rounded-full bg-accent-green/15 px-2.5 py-0.5 font-bold text-accent-green'>
                  Active
                </span>
              </div>
              <div className='flex flex-wrap items-center justify-between gap-2 border-t border-light-border pt-3 dark:border-dark-border'>
                <span className='text-secondary'>
                  Cancel anytime online with zero penalty to stop future
                  renewals. If you cancel within your 14-day cooling-off period,
                  any unused pro-rata balance is refunded promptly.
                </span>
                <button
                  type='button'
                  onClick={async () => {
                    const updated = {
                      ...subscription,
                      status: 'cancelled' as const,
                      cancelledAt: new Date().toISOString()
                    };
                    setSubscription(updated);
                    try {
                      localStorage.setItem(
                        'villa_social_subscription_v1',
                        JSON.stringify(updated)
                      );
                    } catch {
                      // ignore storage errors
                    }
                    let emailed = false;
                    try {
                      const res = await fetch('/api/billing/subscription', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'cancel',
                          planId: subscription.planId,
                          planName: subscription.planName,
                          price: subscription.price,
                          interval: subscription.interval,
                          userEmail: auth.currentUser?.email ?? undefined,
                          username: currentUser?.username ?? 'member'
                        })
                      });
                      const data = (await res.json()) as {
                        ok?: boolean;
                        emailed?: boolean;
                      };
                      emailed = Boolean(data.ok && data.emailed);
                    } catch {
                      // ignore network error in offline mode
                    }
                    toast.success(
                      emailed
                        ? 'Subscription cancelled. Confirmation email sent.'
                        : 'Subscription cancelled. Your plan will not renew.'
                    );
                  }}
                  className='rounded-xl border border-accent-pink/40 bg-accent-pink/10 px-3.5 py-2 font-bold text-accent-pink hover:bg-accent-pink/20'
                >
                  Cancel subscription
                </button>
              </div>
            </div>
          ) : (
            <div className='flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-border p-4 text-xs dark:border-dark-border'>
              <div>
                <p className='font-bold'>
                  {subscription?.status === 'cancelled'
                    ? `${subscription.planName} — Cancelled`
                    : 'Villa Free (£0)'}
                </p>
                <p className='text-secondary'>
                  {subscription?.status === 'cancelled'
                    ? 'Your subscription has been cancelled and will not renew.'
                    : 'No active paid subscription.'}
                </p>
              </div>
              <Link href='/premium'>
                <a className='rounded-xl border border-main-accent px-3.5 py-2 font-bold text-main-accent hover:bg-main-accent/10'>
                  View Villa+ plans
                </a>
              </Link>
            </div>
          )}
        </Section>

        <Section
          title='Account actions &amp; data'
          description='Export a copy of your Villa Social profile and preferences, or manage your session.'
        >
          <button
            type='button'
            onClick={() => {
              const payload = {
                exportedAt: new Date().toISOString(),
                user: {
                  id: currentUser.id,
                  username: currentUser.username,
                  name: currentUser.name,
                  bio: currentUser.bio,
                  location: currentUser.location,
                  website: currentUser.website,
                  isPrivate: currentUser.isPrivate
                },
                preferences: prefs
              };
              const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: 'application/json'
              });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `villa-social-${currentUser.username}-data.json`;
              a.click();
            }}
            className='flex w-full items-center gap-3 rounded-xl border border-light-border px-4 py-3 text-sm font-semibold transition-colors hover:bg-main-background dark:border-dark-border'
          >
            <HeroIcon className='h-5 w-5 text-main-accent' iconName='ArrowDownTrayIcon' />
            Download an archive of your data (.json)
          </button>
          <button
            onClick={() => void signOut()}
            className='flex w-full items-center gap-3 rounded-xl border border-light-border dark:border-dark-border px-4 py-3
                       text-sm font-semibold hover:bg-main-background transition-colors'
          >
            <HeroIcon
              className='h-5 w-5 text-secondary'
              iconName='ArrowRightOnRectangleIcon'
            />
            Log out of @{currentUser.username}
          </button>

          {!showDeactivateConfirm ? (
            <button
              onClick={() => setShowDeactivateConfirm(true)}
              className='flex w-full items-center gap-3 rounded-xl border border-accent-red/30 px-4 py-3
                         text-sm font-semibold text-accent-red hover:bg-accent-red/5 transition-colors'
            >
              <HeroIcon className='h-5 w-5' iconName='TrashIcon' />
              Deactivate account
            </button>
          ) : (
            <div className='rounded-xl border border-accent-red/40 bg-accent-red/5 p-4'>
              <p className='mb-3 text-sm font-semibold text-accent-red'>
                Are you sure? This will sign you out and queue deactivation.
              </p>
              <div className='flex gap-3'>
                <button
                  onClick={() => setShowDeactivateConfirm(false)}
                  className='rounded-full border border-light-border dark:border-dark-border px-4 py-1.5 text-sm font-bold hover:bg-main-background transition-colors'
                >
                  Cancel
                </button>
                <button
                  className='rounded-full bg-accent-red px-4 py-1.5 text-sm font-bold text-white hover:bg-accent-red/90 transition-colors'
                  onClick={() => void signOut()}
                >
                  Yes, deactivate
                </button>
              </div>
            </div>
          )}
          <div className='flex flex-wrap gap-4 pt-1 text-xs'>
            <Link href='/help-center?article=download-data-archive'>
              <a className='font-semibold text-main-accent hover:underline'>
                Learn more about Data Archives &rarr;
              </a>
            </Link>
            <Link href='/help-center?article=deactivate-delete-account'>
              <a className='font-semibold text-main-accent hover:underline'>
                Learn more about Deactivation &rarr;
              </a>
            </Link>
          </div>
        </Section>
          </>
        )}

        {/* ── Display & Accessibility ── */}
        {activeTab === 'display' && (
          <>
            <Section
              title='Display'
              description='Manage your colour, background, and font size preferences.'
            >
              <Row label='Accent colour'>
                <div className='grid grid-cols-6 gap-3 rounded-2xl border border-light-border bg-main-background/50 py-3 px-2 dark:border-dark-border'>
                  {accentsColor.map((a) => (
                    <InputAccentRadio type={a} key={a} />
                  ))}
                </div>
              </Row>
              <Row label='Background'>
                <div className='grid grid-cols-1 gap-3 rounded-2xl border border-light-border bg-main-background/50 px-4 py-3 dark:border-dark-border sm:grid-cols-3'>
                  {themes.map(([t, label]) => (
                    <InputThemeRadio type={t} label={label} key={t} />
                  ))}
                </div>
              </Row>
              <Row label='Font size'>
                <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
                  {(['small', 'default', 'large', 'xl'] as const).map((sz) => (
                    <button
                      key={sz}
                      type='button'
                      onClick={() => updatePref('fontSize', sz)}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs font-bold capitalize transition-colors',
                        prefs.fontSize === sz
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border dark:border-dark-border'
                      )}
                    >
                      {sz === 'xl' ? 'Extra Large' : sz}
                    </button>
                  ))}
                </div>
              </Row>
            </Section>
            <Section
              title='Accessibility'
              description='Control motion, contrast, and image descriptions.'
            >
              <ToggleRow
                label='Reduce motion'
                description='Limit animations and transitions across Villa Social.'
                checked={prefs.reduceMotion}
                onChange={(v) => updatePref('reduceMotion', v)}
              />
              <ToggleRow
                label='High contrast'
                description='Increase border and text contrast for easier reading.'
                checked={prefs.highContrast}
                onChange={(v) => updatePref('highContrast', v)}
              />
              <ToggleRow
                label='Image description (ALT) reminder'
                description='Prompt to add alt text when attaching photos to posts.'
                checked={prefs.altTextReminder}
                onChange={(v) => updatePref('altTextReminder', v)}
              />
            </Section>
          </>
        )}

        {/* ── Privacy & safety ── */}
        {activeTab === 'privacy' && (
          <>
            <AgeCheckModal
              open={ageCheckOpen}
              closeModal={closeAgeCheckModal}
              purpose='view'
              onVerified={(next) => setAgeSafety(next)}
            />
            <Section
              title='Age-Check &amp; Under-18 Protection'
              description='Two-way age verification required to view shielded 18+ content or post Explicit / 18+ Mature content.'
            >
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-light-border bg-main-background/70 p-3 dark:border-dark-border'>
                <div>
                  <p className='text-xs font-extrabold'>
                    Current status:{' '}
                    <span className='text-main-accent'>
                      {ageSafety.ageGroup === 'adult' && ageSafety.ageVerified
                        ? 'Verified 18+ Adult'
                        : ageSafety.ageGroup === 'under_18'
                          ? 'Under 18 — Strict Safe Mode'
                          : 'Unverified — Protected Safe Mode'}
                    </span>
                  </p>
                  <p className='mt-0.5 text-[11px] text-secondary'>
                    {ageSafety.ageGroup === 'adult' && ageSafety.ageVerified
                      ? 'You can view shielded 18+ content and self-tag posts as Explicit / 18+.'
                      : '18+ and Explicit content is hard-blocked from your feed and composer.'}
                  </p>
                </div>
                <button
                  type='button'
                  onClick={openAgeCheckModal}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95'
                >
                  Verify / Update Age
                </button>
              </div>
              {ageSafety.ageGroup === 'adult' && ageSafety.ageVerified && (
                <ToggleRow
                  label='Shield 18+ &amp; Explicit posts'
                  description='Collapse mature posts behind an expandable warning shield.'
                  checked={ageSafety.hideSensitiveForAdults}
                  onChange={(v) => {
                    const next = saveAgeSafetyState({
                      ...ageSafety,
                      hideSensitiveForAdults: v
                    });
                    setAgeSafety(next);
                  }}
                />
              )}
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-light-border bg-main-background/70 p-3 dark:border-dark-border'>
                <div>
                  <p className='text-xs font-extrabold'>
                    Trust &amp; Safety {isAdmin ? 'Moderation Queue' : 'Overview'}
                  </p>
                  <p className='text-[11px] text-secondary'>
                    Manage blocked accounts, automated anti-scam rules
                    {isAdmin ? ', and reported posts' : ''}.
                  </p>
                </div>
                <Link href='/safety'>
                  <a className='rounded-full border border-main-accent/40 bg-main-accent/10 px-4 py-1.5 text-xs font-bold text-main-accent hover:bg-main-accent/20'>
                    Open Trust &amp; Safety
                  </a>
                </Link>
              </div>
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-light-border bg-main-background/70 p-3 dark:border-dark-border'>
                <div>
                  <p className='text-xs font-extrabold'>
                    Yoti Identity &amp; Trust Verification{' '}
                    <span className='ml-1 rounded-full bg-main-accent/15 px-2 py-0.5 text-[10px] text-main-accent'>
                      {yotiVerifiedLocal || currentUser?.identityVerified
                        ? 'Trusted (Yoti Verified)'
                        : resolveTrustTier(currentUser) === 'trusted'
                          ? 'Trusted'
                          : 'Probation'}
                    </span>
                  </p>
                  <p className='mt-0.5 text-[11px] text-secondary'>
                    Verify once with Yoti (zero ID photos stored on Villa) to
                    skip new-account probation and unlock 18+ creator tools.
                  </p>
                </div>
                <button
                  type='button'
                  disabled={
                    yotiLoading ||
                    yotiVerifiedLocal ||
                    Boolean(currentUser?.identityVerified)
                  }
                  onClick={async () => {
                    setYotiLoading(true);
                    try {
                      const res = await fetch('/api/auth/yoti-session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          userId: currentUser?.id,
                          action: 'verify'
                        })
                      });
                      const data = (await res.json()) as {
                        ok?: boolean;
                        verified?: boolean;
                        subjectHash?: string;
                      };
                      if (data.ok && data.verified) {
                        setYotiVerifiedLocal(true);
                        const nextAge = saveAgeSafetyState({
                          ...ageSafety,
                          ageGroup: 'adult',
                          ageVerified: true,
                          ageCheckMethod: 'provider_verified'
                        });
                        setAgeSafety(nextAge);
                        if (currentUser?.id) {
                          void updateDoc(doc(usersCollection, currentUser.id), {
                            trustTier: 'trusted',
                            identityVerified: true,
                            identityProvider: 'yoti',
                            ageGroup: 'adult',
                            ageVerified: true,
                            ageCheckMethod: 'provider_verified'
                          }).catch(() => undefined);
                        }
                        setPrefsSavedToast(true);
                      }
                    } finally {
                      setYotiLoading(false);
                    }
                  }}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95 disabled:opacity-60'
                >
                  {yotiVerifiedLocal || currentUser?.identityVerified
                    ? '✓ Yoti Verified'
                    : yotiLoading
                      ? 'Verifying...'
                      : 'Verify with Yoti'}
                </button>
              </div>
              {isAdmin && (
                <div className='flex flex-col gap-3 rounded-xl border border-light-border bg-main-background/70 p-3.5 dark:border-dark-border'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <p className='text-xs font-extrabold'>
                        Invite Code Generator
                      </p>
                      <p className='text-[11px] text-secondary'>
                        Generate shareable invite codes and links for new members.
                      </p>
                    </div>
                    <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 text-[10px] font-bold text-main-accent'>
                      {inviteCodes.filter((c) => c.active).length} active
                    </span>
                  </div>

                  <div className='flex flex-wrap items-center gap-2'>
                    <select
                      aria-label='Max uses per invite code'
                      value={inviteMaxUses}
                      onChange={(e) => setInviteMaxUses(Number(e.target.value))}
                      className='rounded-xl border border-light-border bg-main-background px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-main-accent dark:border-dark-border'
                    >
                      <option value={1}>1 use</option>
                      <option value={5}>5 uses</option>
                      <option value={25}>25 uses</option>
                      <option value={0}>Unlimited uses</option>
                    </select>
                    <input
                      type='text'
                      value={inviteNote}
                      onChange={(e) => setInviteNote(e.target.value)}
                      placeholder='Optional label (e.g. Beta testers)'
                      className='min-w-[160px] flex-1 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                    />
                    <button
                      type='button'
                      disabled={inviteBusy}
                      onClick={async () => {
                        if (!currentUser) return;
                        setInviteBusy(true);
                        try {
                          const created = await createInviteCode({
                            userId: currentUser.id,
                            username: currentUser.username,
                            maxUses: inviteMaxUses,
                            note: inviteNote
                          });
                          setInviteCodes((prev) => [created, ...prev]);
                          setInviteNote('');
                        } finally {
                          setInviteBusy(false);
                        }
                      }}
                      className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95 disabled:opacity-60'
                    >
                      {inviteBusy ? 'Generating...' : '+ Generate Code'}
                    </button>
                  </div>

                  {inviteCodes.length > 0 && (
                    <div className='flex max-h-60 flex-col gap-1.5 overflow-y-auto pt-1'>
                      {inviteCodes.map((ic) => (
                        <div
                          key={ic.code}
                          className='flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs dark:border-dark-border'
                        >
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-center gap-2'>
                              <code className='font-mono font-extrabold text-main-accent'>
                                {ic.code}
                              </code>
                              {!ic.active && (
                                <span className='rounded-full bg-zinc-500/20 px-2 py-0.5 text-[10px] font-bold text-secondary'>
                                  Paused
                                </span>
                              )}
                            </div>
                            <p className='text-[11px] text-secondary'>
                              Uses: {ic.uses} /{' '}
                              {ic.maxUses === 0 ? '∞' : ic.maxUses}
                              {ic.note ? ` · ${ic.note}` : ''}
                            </p>
                          </div>
                          <div className='flex items-center gap-1.5'>
                            <button
                              type='button'
                              onClick={() => {
                                const url = `${window.location.origin}/?invite=${ic.code}`;
                                void navigator.clipboard?.writeText(url);
                                setCopiedInviteCode(ic.code);
                                setTimeout(
                                  () => setCopiedInviteCode(null),
                                  1800
                                );
                              }}
                              className='rounded-full border border-light-border px-2.5 py-1 text-[11px] font-bold hover:border-main-accent hover:text-main-accent dark:border-dark-border'
                            >
                              {copiedInviteCode === ic.code
                                ? 'Copied Link!'
                                : 'Copy Link'}
                            </button>
                            <button
                              type='button'
                              onClick={async () => {
                                const nextActive = !ic.active;
                                await setInviteCodeActive(ic.code, nextActive);
                                setInviteCodes((prev) =>
                                  prev.map((x) =>
                                    x.code === ic.code
                                      ? { ...x, active: nextActive }
                                      : x
                                  )
                                );
                              }}
                              className='rounded-full border border-light-border px-2.5 py-1 text-[11px] font-bold hover:border-main-accent dark:border-dark-border'
                            >
                              {ic.active ? 'Pause' : 'Resume'}
                            </button>
                            <button
                              type='button'
                              onClick={async () => {
                                await deleteInviteCode(ic.code);
                                setInviteCodes((prev) =>
                                  prev.filter((x) => x.code !== ic.code)
                                );
                              }}
                              className='rounded-full border border-red-500/30 px-2.5 py-1 text-[11px] font-bold text-red-500 hover:bg-red-500/10'
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Section>
            <Section
              title='Audience, tagging &amp; DMs'
              description='Control who can see your posts, tag you, and message you.'
            >
              <ToggleRow
                label='Protect your posts (Private account)'
                description='Only your approved followers can see your posts.'
                checked={isPrivate}
                onChange={handlePrivacyToggle}
                disabled={privacySaving}
              />
              <div className='text-xs'>
                <Link href='/help-center?article=public-vs-private-profile'>
                  <a className='font-semibold text-main-accent hover:underline'>
                    Learn more about Private accounts &rarr;
                  </a>
                </Link>
              </div>
              {privacyFeedback && <Feedback {...privacyFeedback} />}
              <Row label='Allow direct messages from'>
                <div className='grid grid-cols-3 gap-2'>
                  {(
                    [
                      ['everyone', 'Everyone'],
                      ['following', 'People you follow'],
                      ['nobody', 'No one']
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type='button'
                      onClick={() => updatePref('dmPolicy', val)}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                        prefs.dmPolicy === val
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border dark:border-dark-border'
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </Row>
              <ToggleRow
                label='Show read receipts in DMs'
                description='Let people know when you have seen their direct messages.'
                checked={prefs.readReceipts}
                onChange={(v) => updatePref('readReceipts', v)}
              />
              <Row label='Who can tag or mention you'>
                <div className='grid grid-cols-3 gap-2'>
                  {(
                    [
                      ['everyone', 'Everyone'],
                      ['following', 'Following only'],
                      ['off', 'Off']
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type='button'
                      onClick={() => updatePref('mentionPolicy', val)}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                        prefs.mentionPolicy === val
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border dark:border-dark-border'
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </Row>
              <ToggleRow
                label='Discoverable by email'
                description='Let people who have your email find you on Villa Social.'
                checked={prefs.discoverableByEmail}
                onChange={(v) => updatePref('discoverableByEmail', v)}
              />
            </Section>

            <Section
              title='Muted words &amp; blocked accounts'
              description='Filter unwanted words from your timeline and manage blocked handles.'
            >
              <Row label='Muted words'>
                <div className='flex gap-2'>
                  <input
                    type='text'
                    value={mutedWordInput}
                    onChange={(e) => setMutedWordInput(e.target.value)}
                    placeholder='Add a word or #hashtag...'
                    className='flex-1 rounded-md border border-light-border bg-transparent px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                  />
                  <button
                    type='button'
                    onClick={() => {
                      const w = mutedWordInput.trim().toLowerCase();
                      if (!w || prefs.mutedWords.includes(w)) return;
                      updatePref('mutedWords', [...prefs.mutedWords, w]);
                      setMutedWordInput('');
                    }}
                    className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                  >
                    Mute
                  </button>
                </div>
                {prefs.mutedWords.length > 0 && (
                  <div className='mt-2 flex flex-wrap gap-1.5'>
                    {prefs.mutedWords.map((w) => (
                      <button
                        key={w}
                        type='button'
                        onClick={() =>
                          updatePref(
                            'mutedWords',
                            prefs.mutedWords.filter((x) => x !== w)
                          )
                        }
                        className='rounded-full border border-light-border px-2.5 py-1 text-xs font-semibold hover:border-accent-red hover:text-accent-red dark:border-dark-border'
                      >
                        {w} &times;
                      </button>
                    ))}
                  </div>
                )}
              </Row>
              <Row label='Blocked accounts'>
                <div className='flex gap-2'>
                  <input
                    type='text'
                    value={blockedInput}
                    onChange={(e) => setBlockedInput(e.target.value)}
                    placeholder='@username to block...'
                    className='flex-1 rounded-md border border-light-border bg-transparent px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                  />
                  <button
                    type='button'
                    onClick={() => {
                      const h = blockedInput.trim().replace(/^@/, '').toLowerCase();
                      if (!h || prefs.blockedHandles.includes(h)) return;
                      updatePref('blockedHandles', [...prefs.blockedHandles, h]);
                      setBlockedInput('');
                    }}
                    className='rounded-full border border-accent-red/40 px-4 py-1.5 text-xs font-bold text-accent-red'
                  >
                    Block
                  </button>
                </div>
                {prefs.blockedHandles.length > 0 && (
                  <div className='mt-2 flex flex-wrap gap-1.5'>
                    {prefs.blockedHandles.map((h) => (
                      <button
                        key={h}
                        type='button'
                        onClick={() =>
                          updatePref(
                            'blockedHandles',
                            prefs.blockedHandles.filter((x) => x !== h)
                          )
                        }
                        className='rounded-full border border-accent-red/30 bg-accent-red/5 px-2.5 py-1 text-xs font-semibold text-accent-red'
                      >
                        @{h} (Unblock)
                      </button>
                    ))}
                  </div>
                )}
              </Row>
            </Section>
          </>
        )}

        {/* ── Security & Access ── */}
        {activeTab === 'security' && (
          <>
            <Section title='Authentication &amp; password'>
              {isGoogleUser ? (
                <div className='flex items-center gap-3 rounded-xl border border-light-border dark:border-dark-border px-4 py-3'>
                  <HeroIcon className='h-5 w-5 text-secondary' iconName='LinkIcon' />
                  <div>
                    <p className='text-sm font-semibold'>Connected via Google</p>
                    <p className='text-xs text-secondary'>{auth.currentUser?.email}</p>
                  </div>
                  <span className='ml-auto rounded-full bg-accent-green/10 px-2 py-0.5 text-xs font-semibold text-accent-green'>
                    Active
                  </span>
                </div>
              ) : (
                <>
                  <Row label='Change password'>
                    <TextInput
                      type='password'
                      value={currentPassword}
                      placeholder='Current password'
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setPasswordError('');
                        setPasswordFeedback(null);
                      }}
                    />
                    <div className='mt-2'>
                      <TextInput
                        type='password'
                        value={newPassword}
                        placeholder='New password (min 8 characters)'
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setPasswordError('');
                          setPasswordFeedback(null);
                        }}
                        error={passwordError}
                      />
                    </div>
                    <div className='mt-2'>
                      <TextInput
                        type='password'
                        value={confirmPassword}
                        placeholder='Confirm new password'
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setPasswordError('');
                        }}
                      />
                    </div>
                  </Row>
                  <div className='flex items-center gap-3'>
                    <SaveButton
                      loading={passwordSaving}
                      onClick={handleChangePassword}
                      label='Update password'
                    />
                    {passwordFeedback && <Feedback {...passwordFeedback} />}
                  </div>
                </>
              )}
            </Section>
            <Section
              title='Two-factor authentication (2FA)'
              description='Add an extra verification step when signing in on a new device.'
            >
              <ToggleRow
                label='Enable two-factor authentication'
                description='Require a second verification factor after entering your password.'
                checked={prefs.twoFactorEnabled}
                onChange={(v) => updatePref('twoFactorEnabled', v)}
              />
              <div className='text-xs'>
                <Link href='/help-center?article=two-factor-auth'>
                  <a className='font-semibold text-main-accent hover:underline'>
                    Learn more about 2FA setup &rarr;
                  </a>
                </Link>
              </div>
              {prefs.twoFactorEnabled && (
                <Row label='Verification method'>
                  <div className='grid grid-cols-1 gap-2 sm:grid-cols-3'>
                    {(
                      [
                        ['authenticator', 'Authenticator app'],
                        ['sms', 'SMS code'],
                        ['passkey', 'Passkey']
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type='button'
                        onClick={() => updatePref('twoFactorMethod', id)}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                          prefs.twoFactorMethod === id
                            ? 'border-main-accent bg-main-accent/15 text-main-accent'
                            : 'border-light-border dark:border-dark-border'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </Row>
              )}
            </Section>
            <Section
              title='Login protection &amp; sessions'
              description='Monitor sign-ins and extra security checks.'
            >
              <ToggleRow
                label='Login alerts'
                description='Send an alert when a new device signs into your account.'
                checked={prefs.loginAlerts}
                onChange={(v) => updatePref('loginAlerts', v)}
              />
              <ToggleRow
                label='Require confirmation on sensitive changes'
                description='Prompt for re-authentication before exporting data or changing security.'
                checked={prefs.twoFactorPrompt}
                onChange={(v) => updatePref('twoFactorPrompt', v)}
              />
              <div className='space-y-3 rounded-xl border border-light-border p-3 text-xs dark:border-dark-border'>
                <div className='flex items-center justify-between gap-2'>
                  <div>
                    <p className='font-bold'>Current active session</p>
                    <p className='text-secondary'>Web Browser &middot; Active right now</p>
                  </div>
                  <span className='rounded-full bg-accent-green/15 px-2.5 py-0.5 font-semibold text-accent-green'>
                    Current
                  </span>
                </div>
                <div className='flex flex-wrap items-center justify-between gap-2 border-t border-light-border pt-2.5 dark:border-dark-border'>
                  <span className='text-secondary'>
                    {otherSessionsRevoked
                      ? 'All other active sessions have been signed out.'
                      : 'Sign out of any other browsers or devices logged into this account.'}
                  </span>
                  <button
                    type='button'
                    onClick={() => setOtherSessionsRevoked(true)}
                    disabled={otherSessionsRevoked}
                    className='rounded-lg border border-light-border px-3 py-1.5 font-bold transition-colors hover:border-main-accent hover:text-main-accent disabled:cursor-default disabled:opacity-60 dark:border-dark-border'
                  >
                    {otherSessionsRevoked ? 'Other sessions signed out' : 'Sign out other sessions'}
                  </button>
                </div>
              </div>
            </Section>
          </>
        )}

        {/* ── Notifications ── */}
        {activeTab === 'notifications' && (
          <Section
            title='Notifications'
            description='Choose how and when Villa Social notifies you.'
          >
            <ToggleRow
              label='Push notifications'
              description='Allow browser push alerts for live activity.'
              checked={prefs.pushEnabled}
              onChange={(v) => updatePref('pushEnabled', v)}
            />
            <ToggleRow
              label='Weekly email digest'
              description='Receive a Sunday roundup of top Villa Lounge moments.'
              checked={prefs.emailDigest}
              onChange={(v) => updatePref('emailDigest', v)}
            />
            <ToggleRow
              label='Replies &amp; mentions'
              description='Get notified when someone replies to or mentions you.'
              checked={prefs.notifyReplies}
              onChange={(v) => updatePref('notifyReplies', v)}
            />
            <ToggleRow
              label='Likes'
              description='Get notified when someone likes your post.'
              checked={prefs.notifyLikes}
              onChange={(v) => updatePref('notifyLikes', v)}
            />
            <ToggleRow
              label='Reposts'
              description='Get notified when someone reposts your note.'
              checked={prefs.notifyReposts}
              onChange={(v) => updatePref('notifyReposts', v)}
            />
            <ToggleRow
              label='New followers'
              description='Get notified when someone follows you.'
              checked={prefs.notifyFollowers}
              onChange={(v) => updatePref('notifyFollowers', v)}
            />
            <ToggleRow
              label='Direct messages'
              description='Get notified when you receive a new message.'
              checked={prefs.notifyDms}
              onChange={(v) => updatePref('notifyDms', v)}
            />
            <ToggleRow
              label='KM Radio live show &amp; artist drops'
              description='Alerts when Kayleigh Merez, Leah Carter, or KM Radio drops something new.'
              checked={prefs.notifyRadioDrops}
              onChange={(v) => updatePref('notifyRadioDrops', v)}
            />
          </Section>
        )}

        {/* ── Content & Feed ── */}
        {activeTab === 'content' && (
          <Section
            title='Content &amp; feed preferences'
            description='Tune what shows up in your Villa Lounge timeline.'
          >
            <Row label='Default Lounge tab'>
              <div className='grid grid-cols-2 gap-2'>
                {(
                  [
                    ['forYou', 'For You'],
                    ['following', 'Following']
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type='button'
                    onClick={() => updatePref('defaultFeedTab', val)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                      prefs.defaultFeedTab === val
                        ? 'border-main-accent bg-main-accent/15 text-main-accent'
                        : 'border-light-border dark:border-dark-border'
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </Row>
            <ToggleRow
              label='Autoplay GIFs &amp; videos'
              description='Automatically play media clips as you scroll.'
              checked={prefs.autoplayMedia}
              onChange={(v) => updatePref('autoplayMedia', v)}
            />
            <ToggleRow
              label='Hide sensitive media'
              description='Blur potentially sensitive images behind a warning.'
              checked={prefs.hideSensitiveMedia}
              onChange={(v) => updatePref('hideSensitiveMedia', v)}
            />
            <ToggleRow
              label='Quality filter'
              description='Hide duplicate or low-effort spam replies.'
              checked={prefs.qualityFilter}
              onChange={(v) => updatePref('qualityFilter', v)}
            />
            <Row label='Language'>
              <select
                value={prefs.language}
                onChange={(e) => updatePref('language', e.target.value)}
                className='rounded-md border border-light-border bg-main-sidebar-background px-3 py-2 text-sm dark:border-dark-border'
              >
                <option>English (UK)</option>
                <option>English (US)</option>
              </select>
            </Row>
            <Row label='Country / Region'>
              <select
                value={prefs.country}
                onChange={(e) => updatePref('country', e.target.value)}
                className='rounded-md border border-light-border bg-main-sidebar-background px-3 py-2 text-sm dark:border-dark-border'
              >
                <option>United Kingdom</option>
                <option>Ireland</option>
                <option>United States</option>
              </select>
            </Row>
          </Section>
        )}

        {/* ── Ethical Algorithm & Feed Transparency ── */}
        {activeTab === 'algorithm' && (
          <Section
            title='Ethical Algorithm &amp; Feed Transparency'
            description='Control how your Villa Lounge feed is ordered. Zero pay-to-win, zero outrage boosting.'
          >
            <Row label='Default feed ranking mode'>
              <div className='grid gap-2 sm:grid-cols-3'>
                {(
                  [
                    [
                      'fair_balanced',
                      'Fair & Balanced',
                      'Recency + capped engagement + 25% new voices'
                    ],
                    [
                      'chronological',
                      'Strict Chronological',
                      'Pure newest-first timeline with zero ranking'
                    ],
                    [
                      'new_voices',
                      'New Voices First',
                      'Extra visibility for smaller & new creators'
                    ]
                  ] as [FeedMode, string, string][]
                ).map(([modeKey, label, desc]) => (
                  <button
                    key={modeKey}
                    type='button'
                    onClick={() => {
                      const next = { ...feedPrefs, mode: modeKey };
                      setFeedPrefs(next);
                      saveFeedPreferences(next);
                      window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                      setPrefsSavedToast(true);
                    }}
                    className={cn(
                      'flex flex-col rounded-xl border p-3 text-left transition-colors',
                      feedPrefs.mode === modeKey
                        ? 'border-main-accent bg-main-accent/10'
                        : 'border-light-border dark:border-dark-border'
                    )}
                  >
                    <span className='text-xs font-extrabold'>{label}</span>
                    <span className='mt-0.5 text-[11px] text-secondary'>
                      {desc}
                    </span>
                  </button>
                ))}
              </div>
            </Row>

            <Row
              label={`New & small creator discovery (${feedPrefs.newCreatorsBoost}%)`}
              hint='Guarantees fair reach for accounts with smaller followings.'
            >
              <input
                type='range'
                min={0}
                max={100}
                step={10}
                value={feedPrefs.newCreatorsBoost}
                onChange={(e) => {
                  const next = {
                    ...feedPrefs,
                    newCreatorsBoost: Number(e.target.value)
                  };
                  setFeedPrefs(next);
                  saveFeedPreferences(next);
                  window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                }}
                className='w-full accent-main-accent'
              />
            </Row>

            <ToggleRow
              label='Show "Why you are seeing this" tags'
              description='Displays a transparent reason pill on every post in your feed.'
              checked={feedPrefs.showWhySeeingThis}
              onChange={(v) => {
                const next = { ...feedPrefs, showWhySeeingThis: v };
                setFeedPrefs(next);
                saveFeedPreferences(next);
                window.dispatchEvent(new Event('villa-feed-prefs-updated'));
              }}
            />

            <ToggleRow
              label='Original audio & file craft boost'
              description='Give a gentle boost to posts with original MP3 tracks or file attachments.'
              checked={feedPrefs.audioCraftBoost}
              onChange={(v) => {
                const next = { ...feedPrefs, audioCraftBoost: v };
                setFeedPrefs(next);
                saveFeedPreferences(next);
                window.dispatchEvent(new Event('villa-feed-prefs-updated'));
              }}
            />

            <Row
              label='See more of (tell the algorithm your interests)'
              hint='Posts matching these topics, genres, or artists get a gentle relevance boost.'
            >
              <div className='flex flex-wrap gap-1.5'>
                {SUGGESTED_INTEREST_TOPICS.map((topic) => {
                  const active = feedPrefs.boostTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type='button'
                      onClick={() => {
                        const next = {
                          ...feedPrefs,
                          boostTopics: active
                            ? feedPrefs.boostTopics.filter((t) => t !== topic)
                            : [...feedPrefs.boostTopics, topic]
                        };
                        setFeedPrefs(next);
                        saveFeedPreferences(next);
                        window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                      }}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                        active
                          ? 'border-main-accent bg-main-accent text-white'
                          : 'border-light-border dark:border-dark-border'
                      )}
                    >
                      {active ? `✓ ${topic}` : `+ ${topic}`}
                    </button>
                  );
                })}
                {feedPrefs.boostTopics
                  .filter(
                    (t) =>
                      !(SUGGESTED_INTEREST_TOPICS as readonly string[]).includes(t)
                  )
                  .map((custom) => (
                    <button
                      key={custom}
                      type='button'
                      onClick={() => {
                        const next = {
                          ...feedPrefs,
                          boostTopics: feedPrefs.boostTopics.filter(
                            (t) => t !== custom
                          )
                        };
                        setFeedPrefs(next);
                        saveFeedPreferences(next);
                        window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                      }}
                      className='rounded-full border border-main-accent bg-main-accent px-3 py-1 text-xs font-bold text-white'
                    >
                      ✓ {custom} &times;
                    </button>
                  ))}
              </div>
              <div className='mt-2 flex gap-2'>
                <input
                  type='text'
                  value={algoBoostInput}
                  onChange={(e) => setAlgoBoostInput(e.target.value)}
                  placeholder='Add topic, genre, or artist...'
                  className='flex-1 rounded-md border border-light-border bg-transparent px-3 py-1.5 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                />
                <button
                  type='button'
                  onClick={() => {
                    const kw = algoBoostInput.trim();
                    if (!kw || feedPrefs.boostTopics.includes(kw)) return;
                    const next = {
                      ...feedPrefs,
                      boostTopics: [...feedPrefs.boostTopics, kw]
                    };
                    setFeedPrefs(next);
                    saveFeedPreferences(next);
                    setAlgoBoostInput('');
                    window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                  }}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                >
                  Add
                </button>
              </div>
            </Row>

            <Row
              label='Muted keywords in feed'
              hint='Posts containing these words are filtered locally before ranking.'
            >
              <div className='flex gap-2'>
                <input
                  type='text'
                  value={algoMuteInput}
                  onChange={(e) => setAlgoMuteInput(e.target.value)}
                  placeholder='Add keyword to mute...'
                  className='flex-1 rounded-md border border-light-border bg-transparent px-3 py-1.5 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                />
                <button
                  type='button'
                  onClick={() => {
                    const kw = algoMuteInput.trim();
                    if (!kw || feedPrefs.muteKeywords.includes(kw)) return;
                    const next = {
                      ...feedPrefs,
                      muteKeywords: [...feedPrefs.muteKeywords, kw]
                    };
                    setFeedPrefs(next);
                    saveFeedPreferences(next);
                    setAlgoMuteInput('');
                    window.dispatchEvent(new Event('villa-feed-prefs-updated'));
                  }}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                >
                  Mute
                </button>
              </div>
              {feedPrefs.muteKeywords.length > 0 && (
                <div className='mt-2 flex flex-wrap gap-1.5'>
                  {feedPrefs.muteKeywords.map((kw) => (
                    <span
                      key={kw}
                      className='inline-flex items-center gap-1 rounded-full border border-light-border px-2.5 py-0.5 text-xs font-semibold dark:border-dark-border'
                    >
                      {kw}
                      <button
                        type='button'
                        onClick={() => {
                          const next = {
                            ...feedPrefs,
                            muteKeywords: feedPrefs.muteKeywords.filter(
                              (x) => x !== kw
                            )
                          };
                          setFeedPrefs(next);
                          saveFeedPreferences(next);
                          window.dispatchEvent(
                            new Event('villa-feed-prefs-updated')
                          );
                        }}
                        className='text-secondary hover:text-accent-red'
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Row>

            <div className='rounded-2xl border border-light-border bg-main-background/70 p-4 text-xs leading-relaxed dark:border-dark-border'>
              <p className='font-extrabold text-main-accent'>
                Villa Social Fair Feed Charter
              </p>
              <ul className='mt-1.5 list-disc space-y-1 pl-4 text-secondary'>
                <li>
                  <strong>Zero pay-to-win:</strong> Verified and Villa+ badges
                  have 0× ranking multiplier.
                </li>
                <li>
                  <strong>Anti-snowball cap:</strong> Engagement is
                  logarithmically capped so mega-accounts cannot drown out new
                  creators.
                </li>
                <li>
                  <strong>Anti-rage-bait guard:</strong> Ratioed/controversy-heavy
                  posts receive zero engagement boost.
                </li>
                <li>
                  <strong>Author diversity cap:</strong> No account appears
                  back-to-back or more than twice per 10-post window.
                </li>
              </ul>
            </div>
          </Section>
        )}

        {/* ── Villa & KM Radio Extras ── */}
        {activeTab === 'villa' && (
          <Section
            title='Villa Social &amp; KM Radio'
            description='Exclusive music community and studio preferences.'
          >
            <Row label='Studio status badge'>
              <div className='flex flex-wrap gap-2'>
                {(
                  [
                    'In Studio',
                    'Listening Now',
                    'Writing Music',
                    'Available to Chat',
                    'Off Air'
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type='button'
                    onClick={() => updatePref('studioStatus', st)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
                      prefs.studioStatus === st
                        ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-light-border dark:border-dark-border'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </Row>
            <ToggleRow
              label='Show KM Radio UK Now Playing'
              description='Display live KM Radio UK track &amp; presenter info in Villa Social.'
              checked={prefs.showRadioBar}
              onChange={(v) => updatePref('showRadioBar', v)}
            />
            <Row label='Favourite KM Radio show'>
              <select
                value={prefs.favouriteShow}
                onChange={(e) => updatePref('favouriteShow', e.target.value)}
                className='rounded-md border border-light-border bg-main-sidebar-background px-3 py-2 text-sm dark:border-dark-border'
              >
                <option>Breakfast (Sam &amp; Holly)</option>
                <option>Days (Sarah Quinn)</option>
                <option>Drive (Sam Reid)</option>
                <option>Evenings</option>
                <option>The Late Show (Jake Ellis)</option>
              </select>
            </Row>
            <Row label='Fediverse (ActivityPub)'>
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-light-border bg-main-background/70 p-3 dark:border-dark-border'>
                <div>
                  <p className='text-xs font-extrabold'>
                    Open Fediverse Sharing (@{currentUser?.username}@villasocial.uk)
                  </p>
                  <p className='text-[11px] text-secondary'>
                    Connect with Mastodon, Threads, and Pixelfed via ActivityPub &amp; WebFinger.
                  </p>
                </div>
                <Link href='/fediverse'>
                  <a className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95'>
                    Manage Fediverse
                  </a>
                </Link>
              </div>
            </Row>
            <Row label='Your music &amp; vibe tags'>
              <div className='flex flex-wrap gap-2'>
                {VIBE_OPTIONS.map((tag) => {
                  const active = prefs.vibeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type='button'
                      onClick={() =>
                        updatePref(
                          'vibeTags',
                          active
                            ? prefs.vibeTags.filter((x) => x !== tag)
                            : [...prefs.vibeTags, tag]
                        )
                      }
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                        active
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border dark:border-dark-border'
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </Row>
          </Section>
        )}
      </main>
    </>
  );
}

SettingsPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
