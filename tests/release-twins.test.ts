import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Release guard: the phone app ships both forms of every source file (in production expo-router takes the
// first route file it finds, which is the .js one), so a missing twin or a twin that calls React.* without
// importing React breaks the store build.
const MOBILE = path.resolve(__dirname, '../mobile');
const SKIP = new Set(['node_modules', 'targets', 'plugins', 'assets']);
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const files = walk(MOBILE);

describe('phone JavaScript twins', () => {
  it('has a .js twin for every .ts/.tsx source file', () => {
    const missing = files
      .filter(f => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'))
      .filter(f => !existsSync(f.replace(/\.tsx?$/, '.js')))
      .map(f => path.relative(MOBILE, f));
    expect(missing).toEqual([]);
  });

  it('imports React in every twin that uses React.*', () => {
    const broken = files
      .filter(f => f.endsWith('.js'))
      .filter(f => {
        const code = readFileSync(f, 'utf8');
        return /\bReact\.[A-Za-z]/.test(code) && !/^import (React\b|\* as React\b)/m.test(code);
      })
      .map(f => path.relative(MOBILE, f));
    expect(broken).toEqual([]);
  });
});
