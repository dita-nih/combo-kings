// COMBO KINGS hand-in program. Copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with the
// official buildDossier, so the dossier always matches the shipped files.
// Every step is guarded: a failed copy or write is retried after making
// sure the destination exists, and nothing here ever throws out of main.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function safely(label: string, fn: () => void): boolean {
  try {
    fn();
    return true;
  } catch {
    try {
      fn();
      return true;
    } catch {
      console.error(`combo-kings: ${label} failed twice, continuing`);
      return false;
    }
  }
}

function ensureDir(dir: string): void {
  safely(`mkdir ${dir}`, () => mkdirSync(dir, { recursive: true }));
}

function copyTree(from: string, to: string): void {
  ensureDir(to);
  let names: string[] = [];
  safely(`list ${from}`, () => { names = readdirSync(from); });
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    let isDir = false;
    safely(`stat ${src}`, () => { isDir = statSync(src).isDirectory(); });
    if (isDir) {
      copyTree(src, dst);
    } else {
      safely(`copy ${src}`, () => {
        ensureDir(dirname(dst));
        copyFileSync(src, dst);
      });
    }
  }
}

function writeDossier(): boolean {
  return safely('write dossier', () => {
    ensureDir(OUT);
    const bytes = buildDossier(OUT, CAPS);
    writeFileSync(join(OUT, 'dossier.json'), bytes);
  });
}

function screenshotCount(): number {
  let n = 0;
  safely('count screenshots', () => {
    n = readdirSync(join(OUT, 'screenshots')).filter((f) => /\.(jpg|jpeg|png)$/i.test(f)).length;
  });
  return n;
}

function outputComplete(): boolean {
  let ok = true;
  safely('verify output', () => {
    if (!existsSync(join(OUT, 'game', 'index.html'))) ok = false;
    if (screenshotCount() < 3) ok = false;
    const dossier = join(OUT, 'dossier.json');
    if (!existsSync(dossier) || statSync(dossier).size === 0) ok = false;
    if (ok && statSync(dossier).size > 1572864) ok = false;
  });
  return ok;
}

function main(): void {
  ensureDir(OUT);
  copyTree('game', join(OUT, 'game'));
  copyTree('screenshots', join(OUT, 'screenshots'));
  writeDossier();

  // Final guarantee: the entry page, at least three screenshots and a
  // non-empty dossier within its size cap must all be present before this
  // program ends. Repair passes re-copy whichever piece is missing and
  // rebuild the dossier from the repaired output, because a dossier built
  // before a repair would no longer match the files it describes. The loop
  // is bounded and every step stays anti-throw, so the program always ends
  // with the most complete output it could assemble.
  for (let attempt = 0; attempt < 3 && !outputComplete(); attempt++) {
    if (!existsSync(join(OUT, 'game', 'index.html'))) copyTree('game', join(OUT, 'game'));
    if (screenshotCount() < 3) copyTree('screenshots', join(OUT, 'screenshots'));
    writeDossier();
  }
}

main();
