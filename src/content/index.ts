import { RAW_ALPHABET, RAW_UNITS } from './generated';
import type { Alphabet, DialogueLine, Item, Lesson, Speakable, Unit } from './types';

export * from './types';

/** Vérifie le contenu au chargement. Refuse un id en double ou une `pair` cassée. */
export function validateUnits(units: Unit[]): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  const add = (id: string, where: string) => {
    if (seen.has(id)) errors.push(`id en double : ${id} (${seen.get(id)} / ${where})`);
    seen.set(id, where);
  };
  for (const u of units) {
    for (const l of u.lessons ?? []) {
      const local = new Map<string, Item>();
      for (const it of l.items ?? []) {
        for (const k of ['id', 'ar', 'ar_tts', 'he', 'fr', 'tokens'] as const) {
          if (!it[k]) errors.push(`${l.id}/${it.id ?? '?'} : champ « ${k} » manquant`);
        }
        add(it.id, l.id);
        local.set(it.id, it);
      }
      for (const line of l.dialogue?.lines ?? []) add(line.id, l.id);
      for (const it of l.items ?? []) {
        if (!it.pair) continue;
        const o = local.get(it.pair);
        if (!o) errors.push(`${it.id} : pair ${it.pair} introuvable`);
        else if (o.pair !== it.id) errors.push(`${it.id} ↔ ${it.pair} : paire non réciproque`);
      }
      if (l.grammar_note && !local.has(l.grammar_note.after_item)) {
        errors.push(`${l.id} : grammar_note.after_item inconnu`);
      }
      for (const s of l.shadowing ?? []) if (!local.has(s)) errors.push(`${l.id} : shadowing ${s} inconnu`);
    }
  }
  return errors;
}

export const UNITS: Unit[] = (RAW_UNITS as Unit[]).slice().sort((a, b) => a.unit - b.unit);
export const ALPHABET = RAW_ALPHABET as Alphabet;
export const CONTENT_ERRORS = validateUnits(UNITS);

/** Leçons dans l'ordre du parcours. */
export const LESSONS: (Lesson & { unit: number; index: number })[] = [];
UNITS.forEach((u) => u.lessons.forEach((l) => LESSONS.push({ ...l, unit: u.unit, index: LESSONS.length })));

export const ITEMS: Item[] = LESSONS.flatMap((l) => l.items);
export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const LESSON_OF_ITEM = new Map<string, string>();
LESSONS.forEach((l) => l.items.forEach((i) => LESSON_OF_ITEM.set(i.id, l.id)));
export const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.id, l]));

export const DIALOGUE_LINES: DialogueLine[] = LESSONS.flatMap((l) => l.dialogue?.lines ?? []);

/** ar → he, d'après les tokens (premier rencontré). Sert aux tuiles de `build`. */
export const TOKEN_HE = new Map<string, string>();
for (const it of ITEMS) for (const t of it.tokens) if (!TOKEN_HE.has(t.ar)) TOKEN_HE.set(t.ar, t.he);

/** Règle des voix (§ 3) : speaker f ou forme féminine → voix de femme. */
export function itemVoice(it: Item): 'm' | 'f' {
  return it.speaker === 'f' || it.gender === 'f' ? 'f' : 'm';
}

export function speakableOfItem(it: Item): Speakable {
  return { id: it.id, ar_tts: it.ar_tts, voice: itemVoice(it) };
}

export function speakableOfLine(l: DialogueLine): Speakable {
  return { id: l.id, ar_tts: l.ar_tts, voice: l.voice };
}

/** Éléments des leçons précédentes (pour les distracteurs). */
export function itemsBefore(lessonId: string): Item[] {
  const idx = LESSON_BY_ID.get(lessonId)?.index ?? 0;
  return LESSONS.slice(0, idx).flatMap((l) => l.items);
}
