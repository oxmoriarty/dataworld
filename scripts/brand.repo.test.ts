import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string): Buffer => fs.readFileSync(path.join(root, file));

function pngSize(file: string): { width: number; height: number } {
  const buf = read(file);
  expect(buf.subarray(1, 4).toString('latin1'), file).toBe('PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('brand files (UI-9)', () => {
  it('has one logo file and a favicon that is a copy of it', () => {
    expect(read('public/brand/logo.svg').toString()).toContain('<svg');
    expect(read('public/favicon.svg').equals(read('public/brand/logo.svg'))).toBe(true);
  });

  it.each([
    ['public/icons/icon-192.png', 192],
    ['public/icons/icon-512.png', 512],
    ['public/icons/apple-touch-icon.png', 180],
    ['public/icons/icon-maskable-512.png', 512],
  ] as const)('%s is a %i px square PNG', (file, size) => {
    expect(pngSize(file)).toEqual({ width: size, height: size });
  });

  it('links the favicon and the touch icon from index.html', () => {
    const html = read('index.html').toString();
    expect(html).toContain('href="/favicon.svg"');
    expect(html).toContain('href="/icons/apple-touch-icon.png"');
  });
});
