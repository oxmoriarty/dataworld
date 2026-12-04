import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSupabaseEnv } from './supabaseEnv';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('readSupabaseEnv', () => {
  it('returns exactly the two approved names and nothing else from the build environment', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_x');
    vi.stubEnv('VITE_VERCEL_GIT_COMMIT_MESSAGE', 'must not appear');
    const env = readSupabaseEnv();
    expect(Object.keys(env).sort()).toEqual(['VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_URL']);
    expect(env).toEqual({
      VITE_SUPABASE_URL: 'https://abc.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
    });
  });
});
