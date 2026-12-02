import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outDir = mkdtempSync(join(tmpdir(), 'villa-safety-test-'));

try {
  execSync(
    `npx.cmd tsc src/lib/safety/scam-detector.ts src/lib/algorithm/ethical-feed.ts src/lib/types/algorithm.ts --outDir "${outDir}" --baseUrl src --module commonjs --target es2020 --esModuleInterop --skipLibCheck`,
    { stdio: 'pipe' }
  );

  const safety = await import(
    pathToFileURL(join(outDir, 'safety', 'scam-detector.js')).href
  );
  const algo = await import(
    pathToFileURL(join(outDir, 'algorithm', 'ethical-feed.js')).href
  );

  const { analyzePostSafety } = safety;
  const { rankEthicalFeed } = algo;

  // 1. Mass-mention tag-bombing (like Bluesky screenshot) -> high_risk
  const tagBomb = analyzePostSafety(
    {
      text: 'Help If U can pls @u1 @u2 @u3 @u4 @u5 @kmradiouk @u7 @u8',
      attachments: null
    },
    { name: 'mahmod-266', followers: [], totalTweets: 1 }
  );
  assert.equal(tagBomb.level, 'high_risk');
  assert.ok(tagBomb.signals.some((s) => s.includes('Mass-mention')));

  // 2. Unicode homoglyph name + chuffed.org + urgency bait from new account -> high_risk
  const scamAppeal = analyzePostSafety(
    {
      text: 'One click can save my family. Please visit www.chuffed.org/project/191040',
      attachments: null
    },
    { name: 'Ønє Clíck Cαn Sαvє', followers: [], totalTweets: 1 }
  );
  assert.equal(scamAppeal.level, 'high_risk');
  assert.ok(scamAppeal.signals.some((s) => s.includes('homoglyph')));
  assert.ok(scamAppeal.signals.some((s) => s.includes('external donation')));

  // 3. Normal music/radio post from established user -> safe
  const normalMusic = analyzePostSafety(
    {
      text: 'Spinning our new acoustic single on KM Radio UK tonight! https://kmrecords.uk',
      attachments: null
    },
    { name: 'Kayleigh Merez', followers: ['a', 'b', 'c', 'd', 'e', 'f'], totalTweets: 25 }
  );
  assert.equal(normalMusic.level, 'safe');

  // 4. Ethical feed excludes high_risk posts from For You
  const now = 1_764_700_000_000;
  const feed = rankEthicalFeed(
    [
      {
        id: 'scam-1',
        text: 'Help If U can pls @a @b @c @d @e @f',
        images: null,
        parent: null,
        userLikes: [],
        createdBy: 'scammer',
        createdAt: { toMillis: () => now },
        updatedAt: null,
        userReplies: 0,
        userRetweets: [],
        user: {
          id: 'scammer',
          name: 'Ønє Clíck',
          username: 'scammer',
          photoURL: '/villa-avatar.svg',
          verified: false,
          following: [],
          followers: [],
          totalTweets: 1
        }
      },
      {
        id: 'safe-1',
        text: 'Acoustic session live now!',
        images: null,
        parent: null,
        userLikes: [],
        createdBy: 'kayleigh',
        createdAt: { toMillis: () => now - 60_000 },
        updatedAt: null,
        userReplies: 0,
        userRetweets: [],
        user: {
          id: 'kayleigh',
          name: 'Kayleigh Merez',
          username: 'kayleighmerez',
          photoURL: '/villa-avatar.svg',
          verified: true,
          following: [],
          followers: ['f1'],
          totalTweets: 10
        }
      }
    ],
    null,
    undefined,
    now
  );
  assert.equal(feed.length, 1);
  assert.equal(feed[0].id, 'safe-1');

  console.log('ALL_SAFETY_ANTI_SCAM_TESTS_PASSED (4/4)');
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
