#!/usr/bin/env node
// Génère src/content/generated.ts (liste des fichiers content/unit*.json)
// et src/audio/manifest.ts (fichiers MP3 présents dans assets/audio/).
// Vérifie aussi le contenu : id en double ou `pair` cassée => échec.
// Pour ajouter une unité : déposer content/unitN.json, puis relancer (npm run content).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const AUDIO = path.join(ROOT, 'assets', 'audio');

const unitFiles = fs
  .readdirSync(CONTENT)
  .filter((f) => /^unit\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));

// --- validation minimale (la version complète est scripts/validate_content.py)
const errors = [];
const ids = new Map();
for (const f of unitFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(CONTENT, f), 'utf8'));
  for (const lesson of data.lessons) {
    const local = new Map();
    for (const it of lesson.items) {
      if (ids.has(it.id)) errors.push(`id en double : ${it.id} (${ids.get(it.id)} et ${f})`);
      ids.set(it.id, f);
      local.set(it.id, it);
    }
    for (const line of lesson.dialogue?.lines ?? []) {
      if (ids.has(line.id)) errors.push(`id en double : ${line.id}`);
      ids.set(line.id, f);
    }
    for (const it of lesson.items) {
      if (!it.pair) continue;
      const other = local.get(it.pair);
      if (!other) errors.push(`${it.id} : pair ${it.pair} introuvable`);
      else if (other.pair !== it.id) errors.push(`${it.id} ↔ ${it.pair} : paire non réciproque`);
    }
  }
}
if (errors.length) {
  console.error('Contenu invalide :\n - ' + errors.join('\n - '));
  process.exit(1);
}

const imports = unitFiles.map((f, i) => `import u${i} from '../../content/${f}';`).join('\n');
fs.writeFileSync(
  path.join(ROOT, 'src/content/generated.ts'),
  `// Fichier généré par scripts/gen-index.mjs — ne pas modifier à la main.
${imports}
import alphabet from '../../content/alphabet.json';

export const RAW_UNITS: unknown[] = [${unitFiles.map((_, i) => `u${i}`).join(', ')}];
export const RAW_ALPHABET: unknown = alphabet;
`,
);

// --- audio
fs.mkdirSync(AUDIO, { recursive: true });
const mp3 = new Set(fs.readdirSync(AUDIO).filter((f) => f.endsWith('.mp3')));
const entries = [];
for (const f of [...mp3].sort()) {
  if (f.endsWith('_slow.mp3')) continue;
  const id = f.slice(0, -4);
  const slow = mp3.has(`${id}_slow.mp3`) ? `require('../../assets/audio/${id}_slow.mp3')` : 'null';
  entries.push(`  '${id}': { normal: require('../../assets/audio/${f}'), slow: ${slow} },`);
}
fs.writeFileSync(
  path.join(ROOT, 'src/audio/manifest.ts'),
  `// Fichier généré par scripts/gen-index.mjs — ne pas modifier à la main.
/* eslint-disable */
export const AUDIO: Record<string, { normal: number; slow: number | null }> = {
${entries.join('\n')}
};
`,
);

console.log(`✓ ${unitFiles.length} unité(s), ${ids.size} ids, ${entries.length} fichier(s) audio`);
