// Turkey Run — entrypoint. Stages the playable game and its screenshots into
// the output folder, then writes the dossier the scorer checks against the
// staged copy. Node 22, standard library only, nothing over the network.
// Run it as:  MAKEFUN_OUTPUT_DIR=/some/dir node main.ts
// (with no variable set it writes to /output).

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The entry's root is wherever this file sits: game/ and screenshots/ are
// its neighbours, so the script works from any working directory.
const entryRoot = dirname(fileURLToPath(import.meta.url));

// The scorer's limits for this bounty, as the gate states them.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// The folder the platform hands us for the finished entry. When the variable
// is absent we fall back to the platform's usual /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror one folder of the entry (game files, or screenshots) into the
// output folder, keeping every file's name and place.
function mirrorFolder(name: string): void {
  cpSync(join(entryRoot, name), join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
mirrorFolder('game');
mirrorFolder('screenshots');

// The dossier describes exactly what was just staged, so build it from the
// output folder itself and drop it beside the staged files.
const dossierBytes = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, 'dossier.json'), dossierBytes);

console.log(`turkey-run-game-01 staged in ${outDir}; dossier.json is ${dossierBytes.length} bytes`);
