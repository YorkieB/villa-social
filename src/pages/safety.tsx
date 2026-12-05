import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import {
  loadSafetyReports,
  updateSafetyReportStatus,
  loadBlockedUsers,
  blockUserId,
  unblockUserId
} from '@lib/safety/scam-detector';
import { removeTweet } from '@lib/firebase/utils';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode } from 'react';
import type { SafetyReport } from '@lib/safety/scam-detector';

export default function SafetyPage(): JSX.Element {
  const { isAdmin } = useAuth();
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [tab, setTab] = useState<'open' | 'resolved' | 'blocked'>('open');

  useEffect(() => {
    const sync = (): void => {
      setReports(loadSafetyReports());
      setBlocked(loadBlockedUsers());
    };
    sync();
    window.addEventListener('villa-safety-updated', sync);
    return () => window.removeEventListener('villa-safety-updated', sync);
  }, []);

  const handleAction = async (
    report: SafetyReport,
    action: 'dismiss' | 'delete_and_block'
  ): Promise<void> => {
    if (action === 'dismiss') {
      setReports(updateSafetyReportStatus(report.id, 'dismissed'));
      toast.success('Report dismissed');
      return;
    }
    try {
      await removeTweet(report.tweetId);
    } catch {
      // ignore if local-only or already removed
    }
    blockUserId(report.targetUserId);
    setReports(updateSafetyReportStatus(report.id, 'actioned'));
    toast.success(`Removed post & blocked @${report.targetUsername}`);
  };

  const openReports = reports.filter((r) => r.status === 'open');
  const resolvedReports = reports.filter((r) => r.status !== 'open');
  const shownReports = tab === 'open' ? openReports : resolvedReports;

  return (
    <MainContainer>
      <SEO title='Trust & Safety / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Trust & Safety'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='inline-flex rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
          <button
            type='button'
            onClick={() => setTab('open')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              tab === 'open'
                ? 'bg-main-accent text-white'
                : 'text-light-secondary dark:text-dark-secondary'
            }`}
          >
            Open ({openReports.length})
          </button>
          <button
            type='button'
            onClick={() => setTab('resolved')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              tab === 'resolved'
                ? 'bg-main-accent text-white'
                : 'text-light-secondary dark:text-dark-secondary'
            }`}
          >
            Resolved ({resolvedReports.length})
          </button>
          <button
            type='button'
            onClick={() => setTab('blocked')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              tab === 'blocked'
                ? 'bg-main-accent text-white'
                : 'text-light-secondary dark:text-dark-secondary'
            }`}
          >
            Blocked ({blocked.length})
          </button>
        </div>
      </MainHeader>

      <section className='border-b border-light-border bg-main-background/60 p-4 text-xs dark:border-dark-border'>
        <div className='flex items-center gap-2 font-extrabold text-main-accent'>
          <HeroIcon className='h-4 w-4' iconName='ShieldCheckIcon' />
          Active Automated Protections
        </div>
        <ul className='mt-1.5 grid gap-1 text-light-secondary sm:grid-cols-2 dark:text-dark-secondary'>
          <li>• Max 5 @mentions per post (blocks tag-bombing)</li>
          <li>• Unicode homoglyph &amp; lookalike name detection</li>
          <li>• External crowdfunding / payment link warnings</li>
          <li>• High-risk posts auto-quarantined from For You</li>
          <li>
            • <strong>48h Expedited SLA</strong> for non-consensual intimate
            image reports (<code>safety@villasocial.app</code>)
          </li>
          <li>
            • <strong>48h Defamation Act 2013 s.5</strong> notice forwarding
            (excluding weekends &amp; E&amp;W bank holidays)
          </li>
        </ul>
        <div className='mt-2.5 flex flex-wrap gap-3 text-[11px] font-bold'>
          <Link href='/transparency'>
            <a className='text-main-accent hover:underline'>
              Transparency Report &rarr;
            </a>
          </Link>
          <Link href='/status'>
            <a className='text-main-accent hover:underline'>
              System Status &rarr;
            </a>
          </Link>
          <Link href='/help-center?article=report-spam-illegal-content'>
            <a className='text-main-accent hover:underline'>
              Reporting &amp; Appeals Guide &rarr;
            </a>
          </Link>
        </div>
      </section>

      {!isAdmin && tab !== 'blocked' ? (
        <div className='p-8 text-center text-sm text-light-secondary dark:text-dark-secondary'>
          Admin moderation queue is restricted to Villa Social moderators. You
          can manage your blocked accounts under the Blocked tab.
        </div>
      ) : tab === 'blocked' ? (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {blocked.length === 0 ? (
            <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No blocked accounts.
            </div>
          ) : (
            blocked.map((id) => (
              <div
                key={id}
                className='flex items-center justify-between px-4 py-3 text-sm'
              >
                <span className='font-mono text-xs'>{id}</span>
                <button
                  type='button'
                  onClick={() => {
                    setBlocked(unblockUserId(id));
                    toast.success('Account unblocked');
                  }}
                  className='rounded-full border border-light-border px-3 py-1 text-xs font-bold hover:border-main-accent dark:border-dark-border'
                >
                  Unblock
                </button>
              </div>
            ))
          )}
        </section>
      ) : shownReports.length === 0 ? (
        <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
          No {tab} reports in the queue.
        </div>
      ) : (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {shownReports.map((rep) => (
            <article key={rep.id} className='flex flex-col gap-2 p-4'>
              <div className='flex items-center justify-between gap-2 text-xs'>
                <div className='flex items-center gap-2'>
                  <span className='rounded-full bg-accent-red/15 px-2.5 py-0.5 font-bold text-accent-red'>
                    {rep.reason}
                  </span>
                  <span className='font-bold'>@{rep.targetUsername}</span>
                  <span className='text-light-secondary dark:text-dark-secondary'>
                    · {rep.createdAt}
                  </span>
                </div>
                <span className='uppercase text-[10px] font-bold text-light-secondary'>
                  {rep.status}
                </span>
              </div>
              {rep.tweetText && (
                <p className='rounded-xl border border-light-border bg-main-background p-3 text-xs dark:border-dark-border'>
                  {rep.tweetText}
                </p>
              )}
              {rep.autoSignals && rep.autoSignals.length > 0 && (
                <p className='text-[11px] font-semibold text-amber-700 dark:text-amber-300'>
                  Auto-signals: {rep.autoSignals.join(' · ')}
                </p>
              )}
              {rep.details && (
                <p className='text-xs text-light-secondary dark:text-dark-secondary'>
                  Reporter note: {rep.details}
                </p>
              )}
              {rep.status === 'open' && (
                <div className='mt-1 flex justify-end gap-2'>
                  <button
                    type='button'
                    onClick={() => void handleAction(rep, 'dismiss')}
                    className='rounded-full border border-light-border px-3 py-1 text-xs font-bold dark:border-dark-border'
                  >
                    Dismiss
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleAction(rep, 'delete_and_block')}
                    className='rounded-full bg-accent-red px-3 py-1 text-xs font-bold text-white'
                  >
                    Remove &amp; Block @{rep.targetUsername}
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </MainContainer>
  );
}

SafetyPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
