import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { CustomIcon } from '@components/ui/custom-icon';
import { VillaLogo } from '@components/ui/villa-logo';
import { Button } from '@components/ui/button';

export function LoginMain(): JSX.Element {
  const { signInWithGoogle } = useAuth();
  const [inviteCode, setInviteCode] = useState('');
  const [pledgeAccepted, setPledgeAccepted] = useState(true);
  const [checking, setChecking] = useState(false);

  const handleSecureSignup = async (): Promise<void> => {
    if (!pledgeAccepted) {
      toast.error('Please accept the Villa Safety Pledge to continue.');
      return;
    }
    setChecking(true);
    try {
      const res = await fetch('/api/auth/signup-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode })
      });
      const data = (await res.json()) as { ok: boolean; reason?: string };
      if (!data.ok) {
        toast.error(data.reason ?? 'Sign-up check failed');
        return;
      }
      await signInWithGoogle();
    } catch {
      await signInWithGoogle();
    } finally {
      setChecking(false);
    }
  };

  return (
    <main
      className='grid min-h-screen lg:grid-cols-[1fr,45vw]'
      style={{ backgroundColor: '#0a0a0e' }}
    >
      {/* Left panel — dark brand */}
      <div
        className='relative hidden items-center justify-center lg:flex'
        style={{
          background: 'linear-gradient(135deg, #0a0a0a 0%, #111100 100%)'
        }}
      >
        <div className='flex flex-col items-center gap-6 p-12'>
          <VillaLogo size={120} />
          <h1
            className='text-5xl font-black tracking-widest'
            style={{ color: '#f59e0b', fontFamily: 'Inter, sans-serif' }}
          >
            VILLA SOCIAL
          </h1>
          <p
            className='text-lg font-medium tracking-wide'
            style={{ color: '#71767B' }}
          >
            KM Music Group
          </p>
        </div>
      </div>

      {/* Right panel — dark */}
      <div
        className='flex flex-col items-center justify-between gap-6 p-8 lg:items-start lg:justify-center'
        style={{ backgroundColor: '#0e0e14' }}
      >
        {/* Mobile logo */}
        <i className='mb-0 self-center lg:mb-10 lg:self-auto'>
          <VillaLogo size={42} />
        </i>

        <div className='flex max-w-xs flex-col gap-4 font-inter lg:max-w-none lg:gap-16'>
          <h1
            className='text-3xl font-black lg:text-6xl'
            style={{ lineHeight: 1.1, color: '#E7E9EA' }}
          >
            Your place in the music.
          </h1>
          <h2
            className='hidden text-xl font-bold lg:block lg:text-3xl'
            style={{ color: '#E7E9EA' }}
          >
            Join Villa Social today.
          </h2>
        </div>

        <div className='flex max-w-xs flex-col gap-5 [&_button]:py-2'>
          <div className='grid gap-3 font-bold'>
            <input
              type='text'
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder='Optional invite code'
              className='rounded-xl border px-3 py-2 text-xs font-normal outline-none focus:border-amber-500'
              style={{
                borderColor: '#3a3a4a',
                backgroundColor: '#14141d',
                color: '#E7E9EA'
              }}
            />

            <label
              className='flex cursor-pointer items-start gap-2 text-xs font-normal'
              style={{ color: '#A1A1AA' }}
            >
              <input
                type='checkbox'
                checked={pledgeAccepted}
                onChange={(e) => setPledgeAccepted(e.target.checked)}
                className='mt-0.5 h-3.5 w-3.5 accent-amber-500'
              />
              <span>
                I agree to Villa Social&apos;s anti-scam &amp; anti-spam rules
                (new accounts start in 7-day probation; optional Yoti ID check
                available in Settings).
              </span>
            </label>

            {/* Google sign-in */}
            <Button
              className='flex justify-center gap-2 border font-bold transition-colors
                         hover:bg-white/5 active:bg-white/10 disabled:opacity-50'
              style={{
                borderColor: '#3a3a4a',
                backgroundColor: 'transparent',
                color: '#E7E9EA'
              }}
              disabled={checking}
              onClick={() => void handleSecureSignup()}
            >
              <CustomIcon iconName='GoogleIcon' />{' '}
              {checking ? 'Checking...' : 'Sign up with Google'}
            </Button>

            <p className='text-center text-xs' style={{ color: '#71767B' }}>
              By signing up, you agree to Villa Social&apos;s{' '}
              <Link href='/terms'>
                <a className='underline hover:text-amber-400'>
                  Terms of Service
                </a>
              </Link>{' '}
              and{' '}
              <Link href='/privacy'>
                <a className='underline hover:text-amber-400'>Privacy Policy</a>
              </Link>
              .
            </p>
          </div>

          <div className='flex flex-col gap-3'>
            <p className='font-bold' style={{ color: '#E7E9EA' }}>
              Already have an account?
            </p>
            <Button
              className='border font-bold transition hover:bg-amber-500/10 active:bg-amber-500/20'
              style={{
                borderColor: '#f59e0b',
                color: '#f59e0b',
                backgroundColor: 'transparent'
              }}
              onClick={signInWithGoogle}
            >
              Sign in
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
