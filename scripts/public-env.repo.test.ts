/**
 * Repository rule: the app reads build-time variables one approved name at a time.
 *
 * Vite inlines each `import.meta.env.NAME` property access. A read of the whole `import.meta.env`
 * object (passing it on, spreading it, destructuring it or indexing it with a computed key) makes
 * Vite inline every `VITE_` variable present during the build, including ones a hosting platform
 * adds such as `VITE_VERCEL_GIT_COMMIT_MESSAGE`. This test fails on any such read in `src/`, and on
 * a `VITE_` name that is not on the approved public list in `scripts/lib/secrets.ts`.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { VITE_ALLOWED_NAMES } from './lib/secrets';

const root = path.resolve(import.meta.dirname, '..');

/** Vite's own built-in values, which are not taken from the environment. */
const VITE_BUILTINS = new Set(['PROD', 'DEV', 'MODE', 'BASE_URL', 'SSR']);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|bench)\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function isImportMetaEnv(node: ts.Node): node is ts.PropertyAccessExpression {
  return (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === 'env' &&
    ts.isMetaProperty(node.expression) &&
    node.expression.keywordToken === ts.SyntaxKind.ImportKeyword &&
    node.expression.name.text === 'meta'
  );
}

export interface EnvRead {
  readonly file: string;
  readonly line: number;
  /** The property read, or null for a read of the whole object. */
  readonly name: string | null;
}

export function envReads(file: string, text: string): EnvRead[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const reads: EnvRead[] = [];
  const visit = (node: ts.Node): void => {
    if (isImportMetaEnv(node)) {
      const parent = node.parent;
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      const name =
        ts.isPropertyAccessExpression(parent) && parent.expression === node
          ? parent.name.text
          : null;
      reads.push({ file, line, name });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return reads;
}

function allReads(): EnvRead[] {
  return sourceFiles(path.join(root, 'src')).flatMap((full) =>
    envReads(path.relative(root, full), fs.readFileSync(full, 'utf8')),
  );
}

describe('build-time variables', () => {
  it('are never read as a whole object', () => {
    const whole = allReads()
      .filter((r) => r.name === null)
      .map((r) => `${r.file}:${String(r.line)}`);
    expect(whole).toEqual([]);
  });

  it('are read only by approved public names or Vite built-ins', () => {
    const bad = allReads()
      .filter(
        (r) => r.name !== null && !VITE_BUILTINS.has(r.name) && !VITE_ALLOWED_NAMES.has(r.name),
      )
      .map((r) => `${r.file}:${String(r.line)} ${String(r.name)}`);
    expect(bad).toEqual([]);
  });

  it('reads the Supabase and chain variables', () => {
    const names = new Set(allReads().map((r) => r.name));
    for (const n of [
      'VITE_SUPABASE_URL',
      'VITE_SUPABASE_PUBLISHABLE_KEY',
      'VITE_REGISTRY_ADDRESS',
      'VITE_BASE_RPC_URL',
    ]) {
      expect(names.has(n)).toBe(true);
    }
  });

  it('flags a whole-object read, a spread, an index and a destructuring', () => {
    const sample = [
      'f(import.meta.env);',
      'const a = { ...import.meta.env };',
      "const b = import.meta.env['VITE_X'];",
      'const { VITE_Y } = import.meta.env;',
      'const ok = import.meta.env.VITE_SUPABASE_URL;',
    ].join('\n');
    const reads = envReads('sample.ts', sample);
    expect(reads.filter((r) => r.name === null).map((r) => r.line)).toEqual([1, 2, 3, 4]);
    expect(reads.find((r) => r.line === 5)?.name).toBe('VITE_SUPABASE_URL');
  });
});
