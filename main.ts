// Windward Post — the hand-in program (Node 22, standard library only).
//
// The game is this repository's game/ folder: plain static files a desktop browser loads
// offline, with no build step and no network request. This program hands it in: it copies
// game/ and screenshots/ beside this file into the output directory and writes dossier.json,
// the summary the judge reads, with the kit's vendored library.
//
// Run it locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game with: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this competition's gate holds an entry to: 160 KiB of source text, at most four
// screenshots of at most 256 KiB each, and a game/ of at most 993 files and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: 'game' | 'screenshots'): void {
  const source = join(here, name);
  const target = join(out, name);
  rmSync(target, { recursive: true, force: true });
  if (!existsSync(source)) {
    mkdirSync(target, { recursive: true });
    return;
  }
  cpSync(source, target, { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`windward-post: wrote dossier.json (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`windward-post: no dossier.json written, the entry breaks a cap: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
