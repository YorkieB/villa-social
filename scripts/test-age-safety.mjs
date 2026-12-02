import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outDir = mkdtempSync(join(tmpdir(), 'villa-age-test-'));

try {
  execSync(
    `npx.cmd tsc src/lib/safety/age-safety.ts src/lib/algorithm/ethical-feed.ts src/lib/types/algorithm.ts --outDir "${outDir}" --baseUrl src --module commonjs --target es2020 --esModuleInterop --skipLibCheck`,
    { stdio: 'pipe' }
  );

  const ageMod = await import(
    pathToFileURL(join(outDir, 'safety', 'age-safety.js')).href
  );
  const algoMod = await import(
    pathToFileURL(join(outDir, 'algorithm', 'ethical-feed.js')).href
  );

  const {
    classifyAgeSafety,
    canViewerSeePost,
    canPostExplicitContent,
    calculateAgeFromDob
  } = ageMod;
  const { rankEthicalFeed } = algoMod;

  // 1. Self-tagged mature_18 & untagged gambling/nsfw classification
  assert.equal(
    classifyAgeSafety({ text: 'Check this out', contentRating: 'mature_18' }).rating,
    'mature_18'
  );
  assert.equal(
    classifyAgeSafety({ text: 'Best online casino slots bonus!' }).rating,
    'mature_18'
  );
  assert.equal(
    classifyAgeSafety({ text: 'New acoustic single out Friday!' }).rating,
    'general'
  );

  // 2. Under-18 & unspecified hard-blocked from mature_18, adult gets shield
  assert.equal(canViewerSeePost('mature_18', 'under_18', true), 'block');
  assert.equal(canViewerSeePost('mature_18', 'unspecified', true), 'block');
  assert.equal(canViewerSeePost('mature_18', 'adult', true), 'shield');
  assert.equal(canViewerSeePost('mature_18', 'adult', false), 'allow');
  assert.equal(canViewerSeePost('general', 'under_18', true), 'allow');

  // 3. Two-way posting gate: only verified adults can post explicit/18+
  assert.equal(
    canPostExplicitContent({ ageGroup: 'under_18', ageVerified: true, hideSensitiveForAdults: true }),
    false
  );
  assert.equal(
    canPostExplicitContent({ ageGroup: 'unspecified', ageVerified: false, hideSensitiveForAdults: true }),
    false
  );
  assert.equal(
    canPostExplicitContent({ ageGroup: 'adult', ageVerified: true, hideSensitiveForAdults: true }),
    true
  );

  // 4. DOB calculation
  const refDate = new Date('2026-12-02T00:00:00Z');
  assert.equal(calculateAgeFromDob('2010-05-01', refDate), 16);
  assert.equal(calculateAgeFromDob('2000-01-01', refDate), 26);

  // 5. Ethical feed hard-excludes mature_18 for under_18 viewers, includes for adult
  const now = 1_764_700_000_000;
  const posts = [
    {
      id: 'adult-1',
      text: 'Late night 18+ stream',
      contentRating: 'mature_18',
      images: null,
      parent: null,
      userLikes: [],
      createdBy: 'creator-1',
      createdAt: { toMillis: () => now },
      updatedAt: null,
      userReplies: 0,
      userRetweets: [],
      user: {
        id: 'creator-1',
        name: 'Creator',
        username: 'creator',
        photoURL: '/villa-avatar.svg',
        verified: false,
        following: [],
        followers: ['f1'],
        totalTweets: 5
      }
    },
    {
      id: 'all-1',
      text: 'Guitar chord progression',
      contentRating: 'general',
      images: null,
      parent: null,
      userLikes: [],
      createdBy: 'creator-2',
      createdAt: { toMillis: () => now - 60_000 },
      updatedAt: null,
      userReplies: 0,
      userRetweets: [],
      user: {
        id: 'creator-2',
        name: 'Kayleigh',
        username: 'kayleigh',
        photoURL: '/villa-avatar.svg',
        verified: true,
        following: [],
        followers: ['f1'],
        totalTweets: 10
      }
    }
  ];

  const youthFeed = rankEthicalFeed(posts, null, undefined, now, 'under_18');
  assert.equal(youthFeed.length, 1);
  assert.equal(youthFeed[0].id, 'all-1');

  const adultFeed = rankEthicalFeed(posts, null, undefined, now, 'adult');
  assert.equal(adultFeed.length, 2);

  console.log('ALL_AGE_SAFETY_TESTS_PASSED (5/5)');
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
