// Ember Clash: the entry program (Node 22, standard library only). It hands the game
// in: it copies this repository's game/ and screenshots/ into the output directory and
// writes /output/dossier.json with the vendored make.fun library, which is the summary
// the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice in the grader and both runs must write the same bytes, so it
// does nothing time-dependent and never reads the working directory: every input path
// is resolved from this file's own location.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: the dossier text is capped at 160 KiB, at most four
// screenshots of 256 KiB each, game/ at most 993 files and directories and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap or rule the dossier would break, one line each ----

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  const entries = (path: string): string[] => {
    try {
      return readdirSync(path);
    } catch {
      return [];
    }
  };

  if (!existsSync(gameDir)) found.push('dossier: game/ is missing (the playable game, its index.html at its root)');
  else {
    let count = 0;
    let bytes = 0;
    const walk = (path: string, rel: string) => {
      for (const name of entries(path)) {
        const full = join(path, name);
        const shown = rel === '' ? name : `${rel}/${name}`;
        count += 1;
        const st = lstatSync(full);
        if (!st.isFile() && !st.isDirectory()) found.push(`dossier: game/${shown} is a link or special file (game/ holds plain files and directories only)`);
        if (Buffer.byteLength(shown) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          found.push(`dossier cap: game/${shown} is a path of ${Buffer.byteLength(shown)} bytes (max ${caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES})`);
        }
        if (st.isFile()) bytes += st.size;
        if (st.isDirectory()) walk(full, shown);
      }
    };
    walk(gameDir, '');
    if (count > (caps.game_max_files ?? 993)) found.push(`dossier cap: game/ has ${count} files and directories (max ${caps.game_max_files ?? 993})`);
    if (bytes > (caps.game_max_bytes ?? 50331648)) found.push(`dossier cap: game/ comes to ${bytes} bytes (max ${caps.game_max_bytes ?? 50331648})`);
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) found.push('dossier: game/index.html is missing (the page a browser opens)');
    else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${lstatSync(index).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  if (!existsSync(shotsDir)) found.push('dossier: screenshots/ is missing (it holds the game screenshots, the first by name the cover)');
  else {
    const shots = entries(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)})`);
    }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(full).size > Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES)) {
        found.push(`dossier cap: screenshots/${name} is ${lstatSync(full).size} bytes (max ${Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES)})`);
      }
      const head = readFileSync(full).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
