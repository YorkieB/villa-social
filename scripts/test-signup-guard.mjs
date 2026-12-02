import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outDir = mkdtempSync(join(tmpdir(), 'villa-signup-test-'));

try {
  execSync(
    `npx.cmd tsc src/lib/safety/signup-guard.ts --outDir "${outDir}" --baseUrl src --module commonjs --target es2020 --esModuleInterop --skipLibCheck`,
    { stdio: 'pipe' }
  );

  const mod = await import(
    pathToFileURL(join(outDir, 'safety', 'signup-guard.js')).href
  );
  const {
    validateSignupEmail,
    validateSignupIdentity,
    getTrustPermissions
  } = mod;

  // 1. Disposable emails blocked, real emails allowed
  assert.equal(validateSignupEmail('scam@mailinator.com').ok, false);
  assert.equal(validateSignupEmail('bot@tempmail.com').ok, false);
  assert.equal(validateSignupEmail('fan@gmail.com').ok, true);

  // 2. Homoglyphs & reserved/impersonation handles blocked
  assert.equal(validateSignupIdentity('Ønє Clíck', 'oneclick').ok, false);
  assert.equal(validateSignupIdentity('Support', 'kmrecords_support').ok, false);
  assert.equal(validateSignupIdentity('Admin', 'villasocial').ok, false);
  assert.equal(validateSignupIdentity('Alex Green', 'alex_green99').ok, true);

  // 3. Probation vs Yoti/Verified permissions
  const probationPerms = getTrustPermissions({
    trustTier: 'probation',
    verified: false,
    identityVerified: false
  });
  assert.equal(probationPerms.maxMentions, 2);
  assert.equal(probationPerms.allowExternalLinks, false);
  assert.equal(probationPerms.allowColdDMs, false);

  const yotiPerms = getTrustPermissions({
    trustTier: 'probation',
    identityVerified: true,
    identityProvider: 'yoti'
  });
  assert.equal(yotiPerms.tier, 'trusted');
  assert.equal(yotiPerms.maxMentions, 5);
  assert.equal(yotiPerms.allowExternalLinks, true);
  assert.equal(yotiPerms.allowColdDMs, true);

  console.log('ALL_SIGNUP_GUARD_TESTS_PASSED (3/3)');
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
