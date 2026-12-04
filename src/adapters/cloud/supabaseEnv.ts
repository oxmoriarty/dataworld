/**
 * The only place the Supabase variables are read from the build environment.
 *
 * Vite replaces each `import.meta.env.VITE_*` property access with its value at build time. Reading
 * the whole `import.meta.env` object would instead inline every `VITE_` variable present during the
 * build, for example the `VITE_VERCEL_*` system variables a hosting platform may add (commit
 * message, author login, project ids), into the public JavaScript. So the names are spelled out
 * here, and `scripts/public-env.repo.test.ts` rejects any other whole-object read in `src/`.
 */
import { SUPABASE_KEY_VAR, SUPABASE_URL_VAR } from './supabaseConfig';

export type SupabaseEnv = Readonly<
  Record<typeof SUPABASE_URL_VAR | typeof SUPABASE_KEY_VAR, unknown>
>;

export function readSupabaseEnv(): SupabaseEnv {
  return {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  };
}
