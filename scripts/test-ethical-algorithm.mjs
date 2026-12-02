import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outDir = mkdtempSync(join(tmpdir(), 'villa-algo-test-'));

try {
  execSync(
    `npx.cmd tsc src/lib/algorithm/ethical-feed.ts src/lib/types/algorithm.ts --outDir "${outDir}" --baseUrl src --module commonjs --target es2020 --esModuleInterop --skipLibCheck`,
    { stdio: 'pipe' }
  );

  const algo = await import(
    pathToFileURL(join(outDir, 'algorithm', 'ethical-feed.js')).href
  );
  const { rankEthicalFeed } = algo;

  const now = 1_764_700_000_000;
  const makeUser = (id, overrides = {}) => ({
    id,
    name: id,
    username: id,
    photoURL: '/villa-avatar.svg',
    verified: false,
    following: [],
    followers: Array(100).fill('x'),
    totalTweets: 50,
    ...overrides
  });

  const makePost = (id, author, ageMins = 10, overrides = {}) => ({
    id,
    text: `Post ${id}`,
    images: null,
    parent: null,
    userLikes: [],
    createdBy: author.id,
    createdAt: { toMillis: () => now - ageMins * 60_000 },
    updatedAt: null,
    userReplies: 0,
    userRetweets: [],
    user: author,
    ...overrides
  });

  // 1. Zero pay-to-win: verified flag confers 0 extra score
  const unverified = makeUser('u1', { verified: false });
  const verified = makeUser('u2', { verified: true });
  const rankedPair = rankEthicalFeed(
    [makePost('p1', unverified, 10), makePost('p2', verified, 10)],
    null,
    undefined,
    now
  );
  assert.equal(rankedPair[0].algorithmScore, rankedPair[1].algorithmScore);

  // 2. Anti-rage-bait: ratioed post (replies >> likes) loses engagement boost
  const normal = makePost('norm', makeUser('n1'), 10, {
    userLikes: ['a', 'b', 'c', 'd', 'e'],
    userReplies: 2
  });
  const rage = makePost('rage', makeUser('r1'), 10, {
    userLikes: ['a'],
    userReplies: 40
  });
  const rankedRage = rankEthicalFeed([rage, normal], null, undefined, now);
  assert.equal(rankedRage[0].id, 'norm');

  // 3. Author diversity cap: same author never appears back-to-back when others exist
  const flooder = makeUser('flood');
  const other = makeUser('other');
  const rankedFlood = rankEthicalFeed(
    [
      makePost('f1', flooder, 1),
      makePost('f2', flooder, 2),
      makePost('f3', flooder, 3),
      makePost('o1', other, 15)
    ],
    null,
    undefined,
    now
  );
  assert.notEqual(rankedFlood[0].createdBy, rankedFlood[1].createdBy);

  // 4. Small/new creator gets fair discovery slot
  const mega = makeUser('mega', { followers: Array(5000).fill('f'), totalTweets: 500 });
  const newbie = makeUser('newbie', { followers: ['f1'], totalTweets: 2 });
  const rankedNewbie = rankEthicalFeed(
    [
      makePost('m1', mega, 5, { userLikes: Array(200).fill('l') }),
      makePost('new1', newbie, 5, { userLikes: [] })
    ],
    null,
    undefined,
    now
  );
  assert.ok(rankedNewbie.some((p) => p.id === 'new1' && p.algorithmReason?.includes('New voice')));

  // 5. Chronological mode preserves exact createdAt descending order
  const chrono = rankEthicalFeed(
    [makePost('old', mega, 60), makePost('newest', newbie, 1)],
    null,
    { mode: 'chronological', newCreatorsBoost: 0, audioCraftBoost: false, showWhySeeingThis: true, muteKeywords: [], boostTopics: [], lessTopics: [] },
    now
  );
  assert.equal(chrono[0].id, 'newest');
  assert.equal(chrono[1].id, 'old');

  // 6. Explicit user intent: boostTopics boosts matching posts & sets clear reason
  const genericPost = makePost('gen', mega, 5, { text: 'Coffee time' });
  const acousticPost = makePost('acoust', mega, 20, { text: 'Recording acoustic guitar' });
  const boosted = rankEthicalFeed(
    [genericPost, acousticPost],
    null,
    { mode: 'fair_balanced', newCreatorsBoost: 60, audioCraftBoost: true, showWhySeeingThis: true, muteKeywords: [], boostTopics: ['Acoustic'], lessTopics: [] },
    now
  );
  assert.equal(boosted[0].id, 'acoust');
  assert.equal(boosted[0].algorithmReason, 'Matches your interest: "Acoustic"');

  console.log('ALL_ETHICAL_ALGORITHM_TESTS_PASSED (6/6)');
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
