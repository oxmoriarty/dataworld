/**
 * Build-time guard for Supabase configuration (P15.2, R-13.5 AC1 and AC2).
 *
 * Scans the `VITE_*` process environment and `.env*` files read by Vite for secret credentials,
 * reusing the P1.3 rules. It never requires the variables to be present, and findings never
 * include values.
 */
import fs from 'node:fs';
import path from 'node:path';
import { scanText, VITE_ALLOWED_NAMES, SECRET_NAME_WORD, type Finding } from './secrets.ts';

/**
 * Names Vercel adds to a Vite build by itself (`VITE_VERCEL_*`, for example
 * `VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG`, which is set even with system environment variables
 * turned off). They are skipped, not approved: the app reads build variables only by approved name
 * (`scripts/public-env.repo.test.ts`), so their values cannot reach the bundle, and `scan:dist`
 * still fails if any `VITE_` name other than the approved ones appears in the output. A
 * secret-looking name is never skipped, and the skip applies to the process environment only,
 * never to `.env*` files.
 */
const PLATFORM_VITE_NAME = /^VITE_VERCEL_[A-Z0-9_]+$/;

/** Extra words that keep a platform name from being skipped, on top of the shared secret words. */
const PLATFORM_SECRET_WORD = /(?:^|_)(?:KEY|KEYS|AUTH|CREDENTIAL|CREDENTIALS|CERT|SIGNING)(?:_|$)/;

export function isPlatformViteName(name: string): boolean {
  const rest = name.slice('VITE_'.length);
  return (
    PLATFORM_VITE_NAME.test(name) &&
    !SECRET_NAME_WORD.test(rest) &&
    !PLATFORM_SECRET_WORD.test(rest)
  );
}

/** The platform names present in `vars` that the guard skipped, for a note in the build log. */
export function skippedPlatformNames(vars: Readonly<Record<string, string | undefined>>): string[] {
  return Object.keys(vars).filter(isPlatformViteName).sort();
}

const ENV_FILE = /^\.env(?:\..+)?$/;

/** Scans `NAME=value` lines built from the given variables. */
export function scanEnvVars(vars: Readonly<Record<string, string | undefined>>): Finding[] {
  const out: Finding[] = [];
  for (const [name, value] of Object.entries(vars)) {
    if (!name.startsWith('VITE_')) continue;
    if (isPlatformViteName(name)) {
      // Skipped by name, but the value is still checked for a planted credential.
      if (value !== undefined) {
        for (const f of scanText(`PLATFORM_VALUE=${value}`, `env:${name}`)) {
          out.push({ ...f, line: 0 });
        }
      }
      continue;
    }
    if (!VITE_ALLOWED_NAMES.has(name)) {
      out.push({
        file: `env:${name.replace(/[^A-Za-z0-9_]/g, '?')}`,
        line: 0,
        rule: 'vite-name',
        description: 'VITE_ variable is not an approved public variable',
      });
      continue;
    }
    if (value === undefined) continue;
    for (const f of scanText(`${name}=${value}`, `env:${name}`)) out.push({ ...f, line: 0 });
  }
  return out;
}

/** Scans `.env*` files in `root` (the files Vite loads into the bundle) line by line. */
export function scanEnvFiles(root: string): Finding[] {
  const out: Finding[] = [];
  for (const name of fs.readdirSync(root).sort()) {
    if (!ENV_FILE.test(name) || name === '.env.example') continue;
    const full = path.join(root, name);
    if (!fs.statSync(full).isFile()) continue;
    out.push(...scanText(fs.readFileSync(full, 'utf8'), name));
  }
  return out;
}

export function checkSupabaseEnv(
  root: string,
  vars: Readonly<Record<string, string | undefined>>,
): Finding[] {
  return [...scanEnvVars(vars), ...scanEnvFiles(root)];
}
