// Gobble Dash entry point for make.fun (Node 22, standard library only).
// Copies the static offline game/ bundle and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and generates the deterministic dossier.json via the unchanged kit helper.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectory(srcName: string, required: boolean): void {
  const srcPath = join(rootDir, srcName);
  const destPath = join(outputDir, srcName);
  if (!existsSync(srcPath)) {
    if (required) throw new Error(`Missing required directory: ${srcName}`);
    mkdirSync(destPath, { recursive: true });
    return;
  }
  cpSync(srcPath, destPath, { recursive: true });
}

function handInEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  copyDirectory('game', true);
  copyDirectory('screenshots', false);

  const dossierBytes = buildDossier(outputDir, GATE_LIMITS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
}

handInEntry();
