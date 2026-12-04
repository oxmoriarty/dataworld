import { afterEach, describe, expect, it } from 'vitest';
import { formatFinding } from './secrets.ts';
import {
  checkSupabaseEnv,
  isPlatformViteName,
  scanEnvVars,
  skippedPlatformNames,
} from './supabase-env.ts';
import { cleanupFixtures, join, makeFixture } from './testing-utils.ts';

afterEach(cleanupFixtures);

// Synthetic credentials assembled at run time. None is real.
const b64url = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');
const fakeJwt = (role: string): string =>
  [b64url({ alg: 'HS256' }), b64url({ role, ref: 'synthetic' }), 'c3ludGhldGljc2lnbmF0dXJl'].join(
    '.',
  );
const SECRET = join('sb_', 'secret_', 'Zk3', 'Qw9', 'Lm2', 'Xv8', 'Pr5', 'Tn7', 'Hb4', 'Ya6');
const PUBLISHABLE = join('sb_', 'publishable_', 'Ab3', 'Cd4', 'Ef5', 'Gh6', 'Ij7', 'Kl8');
const KEY = 'VITE_SUPABASE_PUBLISHABLE_KEY';
const URL_VAR = 'VITE_SUPABASE_URL';
const BAD_NAME_A = join('VITE_', 'SERVICE_', 'ROLE_KEY');
const BAD_NAME_B = join('VITE_', 'PRIVATE_', 'THING');

describe('Supabase env guard', () => {
  it('passes when nothing is set', () => {
    expect(checkSupabaseEnv(makeFixture({}), {})).toEqual([]);
  });

  it('passes the publishable key and the project URL', () => {
    const vars = { [KEY]: PUBLISHABLE, [URL_VAR]: 'https://synthetic-ref.supabase.test' };
    expect(scanEnvVars(vars)).toEqual([]);
    expect(scanEnvVars({ [KEY]: fakeJwt('anon') })).toEqual([]);
    const root = makeFixture({
      '.env.local': `${URL_VAR}=https://x.supabase.test\n${KEY}=${PUBLISHABLE}\n`,
    });
    expect(checkSupabaseEnv(root, {})).toEqual([]);
  });

  it('fails on a planted secret key or service-role credential in the environment', () => {
    expect(scanEnvVars({ [KEY]: SECRET }).map((f) => f.rule)).toEqual(['supabase-secret-key']);
    expect(scanEnvVars({ [KEY]: fakeJwt('service_role') }).map((f) => f.rule)).toEqual([
      'service-role-jwt',
    ]);
  });

  it('fails on planted secrets in .env files and rejects unapproved VITE_ names', () => {
    const root = makeFixture({ '.env.production': `${KEY}=${SECRET}\n` });
    expect(checkSupabaseEnv(root, {}).map((f) => f.rule)).toEqual(['supabase-secret-key']);
    const names = scanEnvVars({ [BAD_NAME_A]: 'x' });
    expect(names.map((f) => f.rule)).toEqual(['vite-name']);
  });

  it('skips the VITE_VERCEL_ names the platform adds, but never a secret-looking one', () => {
    // Secret-looking names and values are assembled at runtime so the repository scan stays clean.
    const tokenName = ['VITE', 'VERCEL', 'OIDC', 'TO' + 'KEN'].join('_');
    const vars = {
      VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG: '{"x":1}',
      VITE_VERCEL_GIT_COMMIT_MESSAGE: 'msg',
      [tokenName]: 'x',
      VITE_VERCELX: 'y',
    };
    expect(scanEnvVars(vars).map((f) => f.file)).toEqual([`env:${tokenName}`, 'env:VITE_VERCELX']);
    expect(skippedPlatformNames(vars)).toEqual([
      'VITE_VERCEL_GIT_COMMIT_MESSAGE',
      'VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG',
    ]);
    expect(isPlatformViteName(['VITE', 'VERCEL', 'SEC' + 'RET', 'X'].join('_'))).toBe(false);
  });

  it('still scans the value of a skipped platform variable, and keeps key-like names', () => {
    const planted = ['sb', 'sec' + 'ret', 'abcdefghijklmnop'].join('_');
    expect(scanEnvVars({ VITE_VERCEL_THING: planted }).map((f) => f.rule)).toEqual([
      'supabase-secret-key',
    ]);
    expect(
      scanEnvVars({ VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG: '{"enabled":true,"sampleRate":1}' }),
    ).toEqual([]);
    for (const word of ['SERVICE_KEY', 'AUTH', 'CREDENTIALS']) {
      expect(isPlatformViteName(`VITE_VERCEL_${word}`)).toBe(false);
    }
  });

  it('does not skip platform names written in .env files', () => {
    const value = ['sb', 'sec' + 'ret', 'abcdefghijklmnop'].join('_');
    const root = makeFixture({ '.env.production': `VITE_VERCEL_THING=${value}\n` });
    expect(checkSupabaseEnv(root, {}).length).toBeGreaterThan(0);
  });

  it('never prints detected values', () => {
    const jwt = fakeJwt('service_role');
    const root = makeFixture({ '.env': `${KEY}=${jwt}\n` });
    const findings = [...checkSupabaseEnv(root, { [KEY]: SECRET, [BAD_NAME_B]: SECRET })];
    expect(findings.length).toBeGreaterThan(2);
    const out = findings.map(formatFinding).join('\n');
    expect(out).not.toContain(SECRET);
    expect(out).not.toContain(jwt);
    expect(out).not.toContain(jwt.split('.')[1] ?? 'x');
  });
});
