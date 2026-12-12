// Reads data/mock-data.json (re-read on every call, so edits show up without a restart).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.js';

const FILE = path.join(ROOT, 'data', 'mock-data.json');
let cached = null;
let mtime = 0;

export function db() {
  const m = fs.statSync(FILE).mtimeMs;
  if (!cached || m !== mtime) {
    cached = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    mtime = m;
  }
  return cached;
}

export const LANGS = ['ar', 'fr'];
export const langOf = (l) => (LANGS.includes(l) ? l : 'ar');
