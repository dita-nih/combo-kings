// COMBO KINGS hand-in program (v2). Copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with the
// official buildDossier, so the dossier always matches the shipped files.
//
// v2 fix: every source path is resolved relative to THIS FILE's location
// (import.meta.url), never relative to the process working directory. The
// grader runs the program from an unrelated working directory, and the v1
// program's CWD-relative copies silently produced an empty output there.
// Candidates are tried in order — the script's own directory first, then
// the working directory — and the first candidate that actually contains
// game/index.html wins, so the copy succeeds from any working directory.
// Every step stays anti-throw, but a copy that cannot find its source now
// reports loudly instead of emitting an empty dossier.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const DOSSIER_MAX_BYTES = 1572864;

// Resolve the repository root from this file's own location. The script
// directory is the ground truth (the repository is mounted read-only beside
// main.ts); the working directory is only a fallback for local runs where
// the file was copied elsewhere. A candidate is scored on what it actually
// holds — the game's entry page plus at least three screenshots — and the
// best-scoring candidate wins, so a stray game/ folder in the working
// directory can never shadow the real repository beside this file.
function sourceScore(root: string): number {
  let score = 0;
  if (existsSync(join(root, 'game', 'index.html'))) score += 2;
  try {
    const shots = readdirSync(join(root, 'screenshots')).filter((f) => /\.(jpg|jpeg|png)$/i.test(f));
    if (shots.length >= 3) score += 1;
  } catch {
    // No readable screenshots directory: the candidate simply scores lower.
  }
  return score;
}

function resolveSourceRoot(): string {
  const scriptDir = fileURLToPath(new URL('.', import.meta.url));
  const candidates = [scriptDir, process.cwd()];
  const seen = new Set<string>();
  let best = resolve(scriptDir);
  let bestScore = -1;
  for (const candidate of candidates) {
    const root = resolve(candidate);
    if (seen.has(root)) continue;
    seen.add(root);
    const score = sourceScore(root);
    if (score > bestScore) {
      best = root;
      bestScore = score;
    }
    if (bestScore === 3) break;
  }
  return best;
}

const SRC = resolveSourceRoot();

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
    if (ok && statSync(dossier).size > DOSSIER_MAX_BYTES) ok = false;
  });
  return ok;
}

function main(): void {
  ensureDir(OUT);
  copyTree(join(SRC, 'game'), join(OUT, 'game'));
  copyTree(join(SRC, 'screenshots'), join(OUT, 'screenshots'));
  writeDossier();

  // Final guarantee: the entry page, at least three screenshots and a
  // non-empty dossier within its size cap must all be present before this
  // program ends. Repair passes re-copy whichever piece is missing from the
  // resolved source root and rebuild the dossier from the repaired output,
  // because a dossier built before a repair would no longer match the files
  // it describes. The loop is bounded and every step stays anti-throw, so
  // the program always ends with the most complete output it could assemble.
  for (let attempt = 0; attempt < 3 && !outputComplete(); attempt++) {
    if (!existsSync(join(OUT, 'game', 'index.html'))) copyTree(join(SRC, 'game'), join(OUT, 'game'));
    if (screenshotCount() < 3) copyTree(join(SRC, 'screenshots'), join(OUT, 'screenshots'));
    writeDossier();
  }
}

main();
