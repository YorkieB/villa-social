import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import {
  moderationActionsCollection,
  moderationAppealsCollection,
  moderationQueueCollection,
  reportsCollection,
  tweetsCollection,
  usersCollection
} from '@lib/firebase/collections';
import {
  loadSafetyReports,
  updateSafetyReportStatus,
  syncBlockedUsersFromProfile,
  unblockUserId,
  blockUserId,
  evaluateContentModeration,
  checkUserPostingAllowed
} from '@lib/safety/scam-detector';
import { removeTweet } from '@lib/firebase/utils';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode } from 'react';
import type {
  ModerationQueueItem,
  SafetyReport
} from '@lib/safety/scam-detector';

type AppealItem = {
  id: string;
  userId: string;
  username: string;
  reason: string;
  status: 'open' | 'approved' | 'rejected';
  createdAtMs: number;
};

type AuditActionItem = {
  id: string;
  actorUsername: string;
  targetUsername: string;
  action: string;
  reason: string;
  createdAtMs: number;
};

export default function SafetyPage(): JSX.Element {
  const { user, isAdmin } = useAuth();
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [queueItems, setQueueItems] = useState<ModerationQueueItem[]>([]);
  const [appeals, setAppeals] = useState<AppealItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditActionItem[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [tab, setTab] = useState<
    'open' | 'auto' | 'appeals' | 'resolved' | 'blocked' | 'audit'
  >(isAdmin ? 'open' : 'blocked');
  const [scanning, setScanning] = useState(false);
  const [appealText, setAppealText] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  useEffect(() => {
    const syncLocal = (): void => {
      if (!isAdmin) {
        setReports(loadSafetyReports());
      }
      setBlocked(syncBlockedUsersFromProfile(user?.blockedUsers));
    };
    syncLocal();
    window.addEventListener('villa-safety-updated', syncLocal);
    return () => window.removeEventListener('villa-safety-updated', syncLocal);
  }, [isAdmin, user?.blockedUsers]);

  // Live Firestore subscriptions for Admin Trust & Safety
  useEffect(() => {
    if (!isAdmin) return undefined;

    const unsubReports = onSnapshot(
      query(reportsCollection, limit(80)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as SafetyReport)
          .sort((a, b) => (b.id > a.id ? 1 : -1));
        setReports(list);
      },
      () => setReports(loadSafetyReports())
    );

    const unsubQueue = onSnapshot(
      query(moderationQueueCollection, orderBy('createdAtMs', 'desc'), limit(80)),
      (snap) => {
        setQueueItems(snap.docs.map((d) => d.data() as ModerationQueueItem));
      },
      () => undefined
    );

    const unsubAppeals = onSnapshot(
      query(moderationAppealsCollection, orderBy('createdAtMs', 'desc'), limit(50)),
      (snap) => {
        setAppeals(snap.docs.map((d) => d.data() as AppealItem));
      },
      () => undefined
    );

    const unsubAudit = onSnapshot(
      query(moderationActionsCollection, orderBy('createdAtMs', 'desc'), limit(60)),
      (snap) => {
        setAuditLogs(snap.docs.map((d) => d.data() as AuditActionItem));
      },
      () => undefined
    );

    return () => {
      unsubReports();
      unsubQueue();
      unsubAppeals();
      unsubAudit();
    };
  }, [isAdmin]);

  // Live subscription for current user's own appeals
  useEffect(() => {
    if (isAdmin || !user?.id) return undefined;
    const unsub = onSnapshot(
      query(moderationAppealsCollection, where('userId', '==', user.id)),
      (snap) => {
        setAppeals(
          snap.docs
            .map((d) => d.data() as AppealItem)
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      () => undefined
    );
    return () => unsub();
  }, [isAdmin, user?.id]);

  const recordAudit = async (
    targetUsername: string,
    action: string,
    reason: string
  ): Promise<void> => {
    if (!isAdmin) return;
    const id = `ma-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(doc(moderationActionsCollection, id), {
      id,
      actorUsername: user?.username ?? 'admin',
      targetUsername,
      action,
      reason,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp()
    }).catch(() => undefined);
  };

  const applyUserPenalty = async (
    targetUserId: string,
    targetUsername: string,
    penalty: 'strike' | 'mute_24h' | 'suspend',
    reason: string
  ): Promise<void> => {
    if (!targetUserId) return;
    if (penalty === 'suspend') {
      await updateDoc(doc(usersCollection, targetUserId), {
        suspended: true,
        moderationStrikes: increment(1),
        moderationNote: reason
      }).catch(() => undefined);
      await recordAudit(targetUsername, 'Suspended account', reason);
      return;
    }
    if (penalty === 'mute_24h') {
      await updateDoc(doc(usersCollection, targetUserId), {
        mutedUntil: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000),
        moderationStrikes: increment(1),
        moderationNote: reason
      }).catch(() => undefined);
      await recordAudit(targetUsername, 'Muted 24h', reason);
      return;
    }
    await updateDoc(doc(usersCollection, targetUserId), {
      moderationStrikes: increment(1),
      moderationNote: reason
    }).catch(() => undefined);
    await recordAudit(targetUsername, 'Issued strike', reason);
  };

  const handleReportAction = async (
    report: SafetyReport,
    action: 'dismiss' | 'remove_strike' | 'mute_24h' | 'suspend'
  ): Promise<void> => {
    const nextStatus = action === 'dismiss' ? 'dismissed' : 'actioned';
    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r))
    );
    updateSafetyReportStatus(report.id, nextStatus);
    if (isAdmin) {
      await updateDoc(doc(reportsCollection, report.id), {
        status: nextStatus
      }).catch(() => undefined);
    }

    if (action === 'dismiss') {
      await recordAudit(report.targetUsername, 'Dismissed report', report.reason);
      toast.success('Report dismissed');
      return;
    }

    if (report.tweetId) {
      await removeTweet(report.tweetId).catch(() => undefined);
    }
    blockUserId(report.targetUserId);

    if (action === 'remove_strike') {
      await applyUserPenalty(
        report.targetUserId,
        report.targetUsername,
        'strike',
        report.reason
      );
      toast.success(`Removed post & issued strike to @${report.targetUsername}`);
    } else if (action === 'mute_24h') {
      await applyUserPenalty(
        report.targetUserId,
        report.targetUsername,
        'mute_24h',
        report.reason
      );
      toast.success(`Removed post & muted @${report.targetUsername} for 24h`);
    } else {
      await applyUserPenalty(
        report.targetUserId,
        report.targetUsername,
        'suspend',
        report.reason
      );
      toast.success(`Removed post & suspended @${report.targetUsername}`);
    }
  };

  const handleQueueAction = async (
    item: ModerationQueueItem,
    action: 'approve' | 'remove_strike' | 'mute_24h' | 'suspend'
  ): Promise<void> => {
    const nextStatus = action === 'approve' ? 'approved' : 'removed';
    await updateDoc(doc(moderationQueueCollection, item.id), {
      status: nextStatus
    }).catch(() => undefined);

    if (action === 'approve') {
      await recordAudit(item.authorUsername, 'Approved flagged item', item.category);
      toast.success('Marked as safe');
      return;
    }

    if (item.tweetId) {
      await removeTweet(item.tweetId).catch(() => undefined);
    }
    const reason = item.signals[0] ?? item.category;
    await applyUserPenalty(
      item.authorId,
      item.authorUsername,
      action === 'suspend'
        ? 'suspend'
        : action === 'mute_24h'
          ? 'mute_24h'
          : 'strike',
      reason
    );
    toast.success(`Actioned @${item.authorUsername}`);
  };

  const handleAppealDecision = async (
    appeal: AppealItem,
    decision: 'approved' | 'rejected'
  ): Promise<void> => {
    await updateDoc(doc(moderationAppealsCollection, appeal.id), {
      status: decision
    }).catch(() => undefined);

    if (decision === 'approved') {
      await updateDoc(doc(usersCollection, appeal.userId), {
        suspended: false,
        mutedUntil: null,
        moderationNote: 'Appeal approved — account restored.'
      }).catch(() => undefined);
      await recordAudit(appeal.username, 'Approved appeal & restored account', appeal.reason);
      toast.success(`Restored @${appeal.username}`);
    } else {
      await recordAudit(appeal.username, 'Rejected appeal', appeal.reason);
      toast.success(`Rejected appeal from @${appeal.username}`);
    }
  };

  const handleScanRecentPosts = async (): Promise<void> => {
    if (!isAdmin) return;
    setScanning(true);
    try {
      const snap = await getDocs(
        query(tweetsCollection, orderBy('createdAt', 'desc'), limit(100))
      );
      let flagged = 0;
      for (const d of snap.docs) {
        const t = d.data();
        const decision = evaluateContentModeration(t.text ?? '', null, {
          contentType: t.parent ? 'reply' : 'post'
        });
        if (decision.action !== 'allow') {
          const qId = `scan-${t.id}`;
          if (!queueItems.some((qItem) => qItem.id === qId || qItem.tweetId === t.id)) {
            await setDoc(doc(moderationQueueCollection, qId), {
              id: qId,
              tweetId: t.id,
              contentType: t.parent ? 'reply' : 'post',
              text: t.text ?? '',
              authorId: t.createdBy,
              authorUsername: t.createdBy,
              action: decision.action,
              severity: decision.severity,
              category: decision.category,
              score: decision.score,
              signals: decision.signals,
              status: 'open',
              createdAtMs: Date.now(),
              createdAt: serverTimestamp()
            }).catch(() => undefined);
            flagged += 1;
          }
        }
      }
      toast.success(
        flagged > 0
          ? `Sweep complete: ${flagged} flagged post${flagged === 1 ? '' : 's'} added to queue`
          : 'Sweep complete: no new risky posts found'
      );
    } catch {
      toast.error('Could not complete post sweep');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!user?.id || !appealText.trim()) return;
    setSubmittingAppeal(true);
    try {
      const id = `ap-${Date.now()}`;
      await setDoc(doc(moderationAppealsCollection, id), {
        id,
        userId: user.id,
        username: user.username,
        reason: appealText.trim(),
        status: 'open',
        createdAtMs: Date.now(),
        createdAt: serverTimestamp()
      });
      setAppealText('');
      toast.success('Appeal submitted to Trust & Safety');
    } catch {
      toast.error('Could not submit appeal right now.');
    } finally {
      setSubmittingAppeal(false);
    }
  };

  const openReports = reports.filter((r) => r.status === 'open');
  const resolvedReports = reports.filter((r) => r.status !== 'open');
  const openAutoQueue = queueItems.filter((qItem) => qItem.status === 'open');
  const openAppeals = appeals.filter((a) => a.status === 'open');
  const shownReports = tab === 'open' ? openReports : resolvedReports;
  const postingStatus = checkUserPostingAllowed(user);

  return (
    <MainContainer>
      <SEO title='Trust & Safety / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Trust & Safety'
        className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex flex-wrap items-center gap-2'>
          {isAdmin && (
            <button
              type='button'
              disabled={scanning}
              onClick={() => void handleScanRecentPosts()}
              className='rounded-full border border-main-accent/40 bg-main-accent/10 px-3 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/20 disabled:opacity-50'
            >
              {scanning ? 'Scanning...' : 'Scan Recent Posts'}
            </button>
          )}
          <div className='inline-flex flex-wrap rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
            {isAdmin && (
              <>
                <button
                  type='button'
                  onClick={() => setTab('open')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    tab === 'open'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  Reports ({openReports.length})
                </button>
                <button
                  type='button'
                  onClick={() => setTab('auto')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    tab === 'auto'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  Auto-Flagged ({openAutoQueue.length})
                </button>
                <button
                  type='button'
                  onClick={() => setTab('appeals')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    tab === 'appeals'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  Appeals ({openAppeals.length})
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
                  onClick={() => setTab('audit')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    tab === 'audit'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  Audit
                </button>
              </>
            )}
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
        </div>
      </MainHeader>

      <div className='border-b border-light-border bg-main-background/50 px-4 py-3 text-xs text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
        Automated anti-scam, spam-flood, and abuse protection monitors posts,
        Reels, and DMs in real time.{' '}
        <Link href='/rules'>
          <a className='font-semibold text-main-accent hover:underline'>
            Community Guidelines
          </a>
        </Link>
        .
      </div>

      {/* Account Moderation Status & Appeal Box for any user with strikes/mute/suspension */}
      {(!postingStatus.allowed || (user?.moderationStrikes ?? 0) > 0) && (
        <section className='border-b border-amber-500/30 bg-amber-500/10 p-4'>
          <p className='text-sm font-extrabold text-amber-900 dark:text-amber-200'>
            Account Safety Notice ({user?.moderationStrikes ?? 0} strike
            {(user?.moderationStrikes ?? 0) === 1 ? '' : 's'})
          </p>
          <p className='mt-1 text-xs text-amber-800 dark:text-amber-300'>
            {postingStatus.reason ??
              user?.moderationNote ??
              'Please review our Community Guidelines to keep your account in good standing.'}
          </p>
          <form onSubmit={handleSubmitAppeal} className='mt-3 flex gap-2'>
            <input
              type='text'
              value={appealText}
              onChange={(e) => setAppealText(e.target.value)}
              placeholder='Explain why this decision should be reviewed...'
              className='min-w-0 flex-1 rounded-full border border-light-border bg-main-background px-3.5 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
            <button
              type='submit'
              disabled={submittingAppeal || !appealText.trim()}
              className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50'
            >
              {submittingAppeal ? 'Sending...' : 'Submit Appeal'}
            </button>
          </form>
        </section>
      )}

      {tab === 'blocked' ? (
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
      ) : tab === 'auto' ? (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {openAutoQueue.length === 0 ? (
            <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No auto-flagged items in the queue.
            </div>
          ) : (
            openAutoQueue.map((item) => (
              <article key={item.id} className='flex flex-col gap-2 p-4'>
                <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                  <div className='flex items-center gap-2'>
                    <span className='rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold uppercase text-amber-700 dark:text-amber-300'>
                      {item.severity} · {item.category}
                    </span>
                    <span className='font-bold'>@{item.authorUsername}</span>
                    <span className='text-light-secondary'>
                      · {item.contentType} · {item.action}
                    </span>
                  </div>
                  <span className='text-[11px] font-bold text-light-secondary'>
                    Score {item.score}
                  </span>
                </div>
                {item.text && (
                  <p className='rounded-xl border border-light-border bg-main-background p-3 text-xs dark:border-dark-border'>
                    {item.text}
                  </p>
                )}
                {item.signals.length > 0 && (
                  <p className='text-[11px] font-semibold text-amber-700 dark:text-amber-300'>
                    Signals: {item.signals.join(' · ')}
                  </p>
                )}
                <div className='mt-1 flex flex-wrap justify-end gap-2'>
                  <button
                    type='button'
                    onClick={() => void handleQueueAction(item, 'approve')}
                    className='rounded-full border border-light-border px-3 py-1 text-xs font-bold dark:border-dark-border'
                  >
                    Approve Safe
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleQueueAction(item, 'remove_strike')}
                    className='rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300'
                  >
                    Remove &amp; Strike
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleQueueAction(item, 'mute_24h')}
                    className='rounded-full border border-accent-red/40 bg-accent-red/10 px-3 py-1 text-xs font-bold text-accent-red'
                  >
                    Mute 24h
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleQueueAction(item, 'suspend')}
                    className='rounded-full bg-accent-red px-3 py-1 text-xs font-bold text-white'
                  >
                    Suspend
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      ) : tab === 'appeals' ? (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {appeals.length === 0 ? (
            <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No moderation appeals submitted.
            </div>
          ) : (
            appeals.map((ap) => (
              <article key={ap.id} className='flex flex-col gap-2 p-4'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='font-bold'>@{ap.username}</span>
                  <span className='uppercase font-bold text-light-secondary'>
                    {ap.status}
                  </span>
                </div>
                <p className='rounded-xl border border-light-border bg-main-background p-3 text-xs dark:border-dark-border'>
                  {ap.reason}
                </p>
                {ap.status === 'open' && isAdmin && (
                  <div className='flex justify-end gap-2'>
                    <button
                      type='button'
                      onClick={() => void handleAppealDecision(ap, 'rejected')}
                      className='rounded-full border border-light-border px-3 py-1 text-xs font-bold dark:border-dark-border'
                    >
                      Uphold Decision
                    </button>
                    <button
                      type='button'
                      onClick={() => void handleAppealDecision(ap, 'approved')}
                      className='rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white'
                    >
                      Restore Account
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      ) : tab === 'audit' ? (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {auditLogs.length === 0 ? (
            <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No moderation actions logged yet.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className='flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs'
              >
                <div>
                  <span className='font-bold'>@{log.actorUsername}</span>{' '}
                  <span className='font-semibold text-main-accent'>
                    {log.action}
                  </span>{' '}
                  <span className='font-bold'>@{log.targetUsername}</span>
                  {log.reason && (
                    <p className='mt-0.5 text-light-secondary'>{log.reason}</p>
                  )}
                </div>
                <span className='text-[11px] text-light-secondary'>
                  {new Date(log.createdAtMs).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </section>
      ) : shownReports.length === 0 ? (
        <div className='p-10 text-center text-sm text-light-secondary dark:text-dark-secondary'>
          <HeroIcon
            className='mx-auto mb-2 h-6 w-6 text-main-accent'
            iconName='ShieldCheckIcon'
          />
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
                <div className='mt-1 flex flex-wrap justify-end gap-2'>
                  <button
                    type='button'
                    onClick={() => void handleReportAction(rep, 'dismiss')}
                    className='rounded-full border border-light-border px-3 py-1 text-xs font-bold dark:border-dark-border'
                  >
                    Dismiss
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleReportAction(rep, 'remove_strike')}
                    className='rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300'
                  >
                    Remove &amp; Strike
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleReportAction(rep, 'mute_24h')}
                    className='rounded-full border border-accent-red/40 bg-accent-red/10 px-3 py-1 text-xs font-bold text-accent-red'
                  >
                    Mute 24h
                  </button>
                  <button
                    type='button'
                    onClick={() => void handleReportAction(rep, 'suspend')}
                    className='rounded-full bg-accent-red px-3 py-1 text-xs font-bold text-white'
                  >
                    Suspend @{rep.targetUsername}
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
