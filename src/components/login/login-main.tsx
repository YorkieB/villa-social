import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { redeemInviteCode } from '@lib/firebase/invites';
import { CustomIcon } from '@components/ui/custom-icon';
import { HeroIcon } from '@components/ui/hero-icon';
import { VillaLogo } from '@components/ui/villa-logo';
import { Button } from '@components/ui/button';

function getFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with that email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled in Firebase Console yet.';
    default:
      return (err as Error)?.message || 'Authentication failed. Please try again.';
  }
}

export function LoginMain(): JSX.Element {
  const { query } = useRouter();
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } =
    useAuth();
  const [authTab, setAuthTab] = useState<'signup' | 'signin'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [pledgeAccepted, setPledgeAccepted] = useState(true);
  const [checking, setChecking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const showError = (msg: string): void => {
    setAuthError(msg);
    toast.error(msg);
  };

  useEffect(() => {
    const qInvite = typeof query.invite === 'string' ? query.invite.trim() : '';
    if (qInvite) {
      setInviteCode(qInvite.toUpperCase());
      setAuthTab('signup');
    }
  }, [query.invite]);

  const runSignupPrecheck = async (payload: {
    email?: string;
    name?: string;
    inviteCode: string;
  }): Promise<boolean> => {
    const res = await fetch('/api/auth/signup-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = (await res.json()) as { ok: boolean; reason?: string };
    if (!data.ok) {
      showError(data.reason ?? 'Sign-up check failed');
      return false;
    }
    return true;
  };

  const handleGoogleSignup = async (): Promise<void> => {
    setAuthError(null);
    if (!pledgeAccepted) {
      showError('Please accept the Villa Safety Pledge to continue.');
      return;
    }
    setChecking(true);
    try {
      const ok = await runSignupPrecheck({ inviteCode });
      if (!ok) return;
      await signInWithGoogle();
      if (inviteCode.trim()) await redeemInviteCode(inviteCode);
    } catch (err) {
      showError(getFriendlyAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleEmailSignup = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setAuthError(null);
    if (!pledgeAccepted) {
      showError('Please accept the Villa Safety Pledge to continue.');
      return;
    }
    if (!email.trim() || password.length < 6) {
      showError('Enter a valid email and a password of at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match.');
      return;
    }
    setChecking(true);
    try {
      const ok = await runSignupPrecheck({
        email: email.trim(),
        name: name.trim(),
        inviteCode
      });
      if (!ok) return;
      await signUpWithEmail(email.trim(), password, name.trim());
      if (inviteCode.trim()) await redeemInviteCode(inviteCode);
    } catch (err) {
      showError(getFriendlyAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleEmailSignin = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setAuthError(null);
    if (!email.trim() || !password) {
      showError('Enter your email and password.');
      return;
    }
    setChecking(true);
    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      showError(getFriendlyAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleForgotPassword = async (): Promise<void> => {
    setAuthError(null);
    if (!email.trim()) {
      showError('Enter your email address above first.');
      return;
    }
    try {
      await resetPassword(email.trim());
      toast.success('Password reset email sent — check your inbox.');
    } catch (err) {
      showError(getFriendlyAuthError(err));
    }
  };

  const highlights = [
    {
      title: 'Your Feed, Your Control',
      desc: 'Switch between chronological posts, your connections, or custom feeds — you control what you see.'
    },
    {
      title: 'Share Your Way',
      desc: 'Post updates in Villa Lounge, cut 9:16 clips in Studio, join Circles, and publish long-form Articles.'
    },
    {
      title: 'Scam & Spam Shielded',
      desc: 'Automated tag-bombing detection, 7-day new-account probation, and optional Yoti ID verification.'
    }
  ];

  return (
    <main
      className='relative flex min-h-full flex-col justify-between overflow-hidden px-4 py-6 sm:px-8 lg:px-12'
      style={{
        background:
          'radial-gradient(circle at 18% 15%, rgba(245, 158, 11, 0.14), transparent 42%), radial-gradient(circle at 85% 80%, rgba(245, 158, 11, 0.08), transparent 45%), #0b0b10'
      }}
    >
      {/* Top Brand Bar */}
      <div className='mx-auto flex w-full max-w-6xl items-center justify-between'>
        <div className='flex items-center gap-3'>
          <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-black shadow-md shadow-amber-500/20'>
            <VillaLogo size={24} className='text-black' />
          </span>
          <div className='flex flex-col'>
            <span className='text-sm font-black tracking-wider text-white'>
              VILLA SOCIAL
            </span>
            <span className='text-[11px] font-medium text-zinc-400'>
              by K M Records
            </span>
          </div>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className='mx-auto my-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-[1.15fr,0.85fr] lg:gap-14'>
        {/* Left: Editorial Hero + Feature Bento */}
        <div className='flex flex-col gap-6'>
          <div className='inline-flex w-fit items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-400'>
            <span className='h-2 w-2 rounded-full bg-amber-400' />
            Open Social Network · Join Anytime
          </div>

          <h1 className='text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]'>
            Your place to{' '}
            <span className='text-amber-400'>connect.</span>
          </h1>

          <p className='max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg'>
            An open social network for everyone — share thoughts, photos,
            reels, and conversations with friends and communities, without
            engagement-bait algorithms, pay-to-win reach, or bot noise.
          </p>

          <div className='grid gap-3 pt-2 sm:grid-cols-3'>
            {highlights.map((item) => (
              <div
                key={item.title}
                className='rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4 backdrop-blur-sm'
              >
                <p className='text-xs font-extrabold text-amber-400'>
                  {item.title}
                </p>
                <p className='mt-1.5 text-xs leading-relaxed text-zinc-400'>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Tabbed Auth Card */}
        <div className='mx-auto w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl backdrop-blur-md sm:p-8'>
          {/* Tabs */}
          <div className='mb-6 grid grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-1'>
            <button
              type='button'
              onClick={() => {
                setAuthError(null);
                setAuthTab('signup');
              }}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                authTab === 'signup'
                  ? 'bg-amber-500 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type='button'
              onClick={() => {
                setAuthError(null);
                setAuthTab('signin');
              }}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                authTab === 'signin'
                  ? 'bg-amber-500 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          {authError && (
            <div
              role='alert'
              className='mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-300'
            >
              {authError}
            </div>
          )}

          {authTab === 'signup' ? (
            <form
              onSubmit={(e) => void handleEmailSignup(e)}
              className='flex flex-col gap-3.5'
            >
              <div>
                <h2 className='text-xl font-extrabold text-white'>
                  Join Villa Social
                </h2>
                <p className='mt-1 text-xs text-zinc-400'>
                  Create an account with email &amp; password or Google.
                </p>
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='signup-name'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Display name
                </label>
                <input
                  id='signup-name'
                  type='text'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder='Your name'
                  className='rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                />
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='signup-email'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Email address
                </label>
                <input
                  id='signup-email'
                  type='email'
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='you@example.com'
                  className='rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                />
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='signup-password'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Password <span className='text-zinc-500'>(min 6 chars)</span>
                </label>
                <div className='relative'>
                  <input
                    id='signup-password'
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder='Create a password'
                    className='w-full rounded-xl border border-zinc-700/80 bg-zinc-950/80 py-2 pl-3.5 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                  />
                  <button
                    type='button'
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className='absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-200'
                  >
                    <HeroIcon
                      className='h-4 w-4'
                      iconName={showPassword ? 'EyeSlashIcon' : 'EyeIcon'}
                    />
                  </button>
                </div>
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='signup-confirm-password'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Confirm password
                </label>
                <div className='relative'>
                  <input
                    id='signup-confirm-password'
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder='Re-enter your password'
                    className='w-full rounded-xl border border-zinc-700/80 bg-zinc-950/80 py-2 pl-3.5 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                  />
                  <button
                    type='button'
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className='absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-200'
                  >
                    <HeroIcon
                      className='h-4 w-4'
                      iconName={
                        showConfirmPassword ? 'EyeSlashIcon' : 'EyeIcon'
                      }
                    />
                  </button>
                </div>
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='invite-code'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Invite code <span className='text-zinc-500'>(optional)</span>
                </label>
                <input
                  id='invite-code'
                  type='text'
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder='e.g. VILLA-XXXX-XXXX'
                  className='rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                />
              </div>

              <label className='flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 text-xs leading-relaxed text-zinc-400'>
                <input
                  type='checkbox'
                  checked={pledgeAccepted}
                  onChange={(e) => setPledgeAccepted(e.target.checked)}
                  className='mt-0.5 h-4 w-4 shrink-0 accent-amber-500'
                />
                <span>
                  I agree to Villa Social&apos;s anti-scam &amp; anti-spam rules
                  (new accounts start in 7-day probation; optional Yoti ID check
                  available in Settings).
                </span>
              </label>

              <Button
                type='submit'
                className='flex w-full items-center justify-center rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-black transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-50'
                disabled={checking}
              >
                {checking ? 'Creating account...' : 'Create Account'}
              </Button>

              <div className='flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500'>
                <span className='h-px flex-1 bg-zinc-800' />
                or
                <span className='h-px flex-1 bg-zinc-800' />
              </div>

              <Button
                type='button'
                className='flex w-full items-center justify-center gap-2.5 rounded-xl bg-white py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-50'
                disabled={checking}
                onClick={() => void handleGoogleSignup()}
              >
                <CustomIcon iconName='GoogleIcon' />
                Continue with Google
              </Button>

              <p className='text-center text-[11px] leading-relaxed text-zinc-500'>
                By creating an account, you agree to our{' '}
                <Link href='/terms'>
                  <a className='text-zinc-300 underline hover:text-amber-400'>
                    Terms of Service
                  </a>
                </Link>{' '}
                and{' '}
                <Link href='/rules'>
                  <a className='text-zinc-300 underline hover:text-amber-400'>
                    Community Guidelines
                  </a>
                </Link>
                . Read our{' '}
                <Link href='/privacy'>
                  <a className='text-zinc-300 underline hover:text-amber-400'>
                    Privacy Policy
                  </a>
                </Link>{' '}
                and{' '}
                <Link href='/cookies'>
                  <a className='text-zinc-300 underline hover:text-amber-400'>
                    Cookie Notice
                  </a>
                </Link>{' '}
                to learn how we handle your data.
              </p>
            </form>
          ) : (
            <form
              onSubmit={(e) => void handleEmailSignin(e)}
              className='flex flex-col gap-3.5'
            >
              <div>
                <h2 className='text-xl font-extrabold text-white'>
                  Welcome back
                </h2>
                <p className='mt-1 text-xs text-zinc-400'>
                  Sign in with your email &amp; password or Google.
                </p>
              </div>

              <div className='flex flex-col gap-1'>
                <label
                  htmlFor='signin-email'
                  className='text-xs font-semibold text-zinc-300'
                >
                  Email address
                </label>
                <input
                  id='signin-email'
                  type='email'
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='you@example.com'
                  className='rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                />
              </div>

              <div className='flex flex-col gap-1'>
                <div className='flex items-center justify-between'>
                  <label
                    htmlFor='signin-password'
                    className='text-xs font-semibold text-zinc-300'
                  >
                    Password
                  </label>
                  <button
                    type='button'
                    onClick={() => void handleForgotPassword()}
                    className='text-[11px] font-semibold text-amber-400 hover:underline'
                  >
                    Forgot password?
                  </button>
                </div>
                <div className='relative'>
                  <input
                    id='signin-password'
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder='Your password'
                    className='w-full rounded-xl border border-zinc-700/80 bg-zinc-950/80 py-2 pl-3.5 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-500'
                  />
                  <button
                    type='button'
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className='absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-200'
                  >
                    <HeroIcon
                      className='h-4 w-4'
                      iconName={showPassword ? 'EyeSlashIcon' : 'EyeIcon'}
                    />
                  </button>
                </div>
              </div>

              <Button
                type='submit'
                className='flex w-full items-center justify-center rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-black transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-50'
                disabled={checking}
              >
                {checking ? 'Signing in...' : 'Sign In'}
              </Button>

              <div className='flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500'>
                <span className='h-px flex-1 bg-zinc-800' />
                or
                <span className='h-px flex-1 bg-zinc-800' />
              </div>

              <Button
                type='button'
                className='flex w-full items-center justify-center gap-2.5 rounded-xl bg-white py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 active:scale-[0.99]'
                onClick={() => void signInWithGoogle()}
              >
                <CustomIcon iconName='GoogleIcon' />
                Sign in with Google
              </Button>

              {process.env.NODE_ENV === 'development' && (
                <button
                  type='button'
                  onClick={() => {
                    setAuthError(null);
                    setEmail('demo@villasocial.uk');
                    setPassword('VillaDemo2026!');
                  }}
                  className='w-full rounded-xl border border-zinc-800 bg-zinc-950/60 py-2 text-xs font-semibold text-zinc-400 transition hover:border-amber-500/40 hover:text-amber-400'
                >
                  Fill demo credentials (dev only)
                </button>
              )}

              <p className='text-center text-xs text-zinc-500'>
                New to Villa Social?{' '}
                <button
                  type='button'
                  onClick={() => setAuthTab('signup')}
                  className='font-bold text-amber-400 hover:underline'
                >
                  Create an account
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      <div />
    </main>
  );
}
