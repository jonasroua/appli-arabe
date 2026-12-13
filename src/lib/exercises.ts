// Génération des exercices d'une leçon et d'une séance de révision (SPEC § 6-8).
import {
  DIALOGUE_LINES,
  ITEM_BY_ID,
  ITEMS,
  Item,
  LESSON_BY_ID,
  Lesson,
  itemsBefore,
} from '@/content';

export type Exercise =
  | { uid: string; kind: 'intro'; itemId: string }
  | { uid: string; kind: 'read_choose' | 'listen_choose' | 'fr_to_ar_choose'; itemId: string; options: string[] }
  | { uid: string; kind: 'recall'; itemId: string }
  | { uid: string; kind: 'gender_switch'; itemId: string; target: string; options: string[] }
  | { uid: string; kind: 'build'; lessonId: string; index: number; tiles: string[] }
  | { uid: string; kind: 'grammar'; lessonId: string }
  | { uid: string; kind: 'dialogue_listen'; lessonId: string }
  | { uid: string; kind: 'dialogue_fill'; lessonId: string; lineIndex: number; options: string[] }
  | { uid: string; kind: 'role_play'; lessonId: string }
  | { uid: string; kind: 'shadowing'; itemIds: string[] };

export type ExerciseKind = Exercise['kind'];

/** Numéro de tentative (0 = 1re fois). */
export const attemptOf = (ex: Exercise) => (ex as { attempt?: number }).attempt ?? 0;

/** Exercices notés (ceux qui ont une bonne/mauvaise réponse). */
export const GRADED: ExerciseKind[] = ['read_choose', 'listen_choose', 'fr_to_ar_choose', 'gender_switch', 'build', 'dialogue_fill'];

let counter = 0;
const uid = (k: string) => `${k}_${Date.now().toString(36)}_${(counter++).toString(36)}`;

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Texte affichable d'un id (élément ou réplique). */
export function textOf(id: string): { id: string; ar: string; he: string; lat: string; fr: string } | undefined {
  return ITEM_BY_ID.get(id) ?? DIALOGUE_LINES.find((l) => l.id === id);
}

type Mode = 'fr' | 'ar';

/**
 * Choisit `n` distracteurs : d'abord la leçon, puis les leçons précédentes.
 * Jamais deux sens français identiques ; en mode « ar », jamais deux options identiques à la fois en ar et en he.
 * `excludeSameAr` : écarte les éléments qui s'écrivent pareil que la réponse (ex. كيفك m/f) quand l'exercice
 * montre l'arabe ou fait écouter : sinon la question serait ambiguë.
 */
function pickDistractors(answer: Item, pools: Item[][], n: number, mode: Mode, excludeSameAr: boolean): string[] {
  const chosen: Item[] = [];
  const key = (i: Item) => (mode === 'fr' ? i.fr.trim() : `${i.ar}|${i.he}`);
  const used = new Set([key(answer)]);
  const usedFr = new Set([answer.fr.trim()]);
  for (const pool of pools) {
    for (const it of shuffle(pool)) {
      if (chosen.length >= n) break;
      if (it.id === answer.id) continue;
      if (excludeSameAr && it.ar === answer.ar) continue;
      if (used.has(key(it)) || usedFr.has(it.fr.trim())) continue;
      used.add(key(it));
      usedFr.add(it.fr.trim());
      chosen.push(it);
    }
  }
  return chosen.map((c) => c.id);
}

function choiceExercise(
  kind: 'read_choose' | 'listen_choose' | 'fr_to_ar_choose',
  item: Item,
  pools: Item[][],
): Exercise {
  const mode: Mode = kind === 'fr_to_ar_choose' ? 'ar' : 'fr';
  const distractors = pickDistractors(item, pools, 3, mode, kind !== 'fr_to_ar_choose');
  return { uid: uid(kind), kind, itemId: item.id, options: shuffle([item.id, ...distractors]) };
}

function genderExercise(item: Item, pools: Item[][]): Exercise | null {
  if (!item.pair) return null;
  const target = ITEM_BY_ID.get(item.pair);
  if (!target) return null;
  const used = new Set([`${item.ar}|${item.he}`, `${target.ar}|${target.he}`]);
  const others: string[] = [];
  for (const pool of pools) {
    for (const it of shuffle(pool.filter((p) => p.gender))) {
      if (others.length >= 2) break;
      const k = `${it.ar}|${it.he}`;
      if (used.has(k)) continue;
      used.add(k);
      others.push(it.id);
    }
  }
  return { uid: uid('gender'), kind: 'gender_switch', itemId: item.id, target: target.id, options: shuffle([target.id, item.id, ...others]) };
}

function buildExercise(lesson: Lesson, index: number): Exercise {
  const b = lesson.exercises!.build![index];
  return { uid: uid('build'), kind: 'build', lessonId: lesson.id, index, tiles: shuffle([...b.answer_tokens, ...(b.extra_tokens ?? [])]) };
}

/**
 * Leçon : intro 1-2 → exercices dessus → intro 3-4 → … puis une 2e passe plus difficile.
 * Difficulté : read_choose → listen_choose → fr_to_ar_choose → build → recall.
 * Chaque élément est vu au moins 3 fois, dont 1 recall.
 */
export function buildLessonQueue(lessonId: string): Exercise[] {
  const lesson = LESSON_BY_ID.get(lessonId);
  if (!lesson) return [];
  const pools = [lesson.items, itemsBefore(lessonId)];
  const q: Exercise[] = [];
  const items = lesson.items;

  // Passe 1 : découverte par blocs de 2. Distracteurs : d'abord ce qui a déjà été vu.
  for (let i = 0; i < items.length; i += 2) {
    const chunk = items.slice(i, i + 2);
    const seenPools = [items.slice(0, i + 2), pools[1], items.slice(i + 2)];
    chunk.forEach((it) => q.push({ uid: uid('intro'), kind: 'intro', itemId: it.id }));
    shuffle(chunk).forEach((it) => q.push(choiceExercise('read_choose', it, seenPools)));
  }

  // Passe 2 : production
  // Difficulté croissante : écoute → traduction (+ homme/femme) → construction → rappel.
  const listens: Exercise[] = [];
  const pass2: Exercise[] = [];
  const done = new Set<string>();
  shuffle(items).forEach((it, k) => {
    if (k % 2 === 0) pass2.push(choiceExercise('fr_to_ar_choose', it, pools));
    else listens.push(choiceExercise('listen_choose', it, pools));
  });
  for (const it of items) {
    if (it.pair && !done.has(it.id)) {
      done.add(it.id);
      done.add(it.pair);
      const src = Math.random() < 0.5 ? it : ITEM_BY_ID.get(it.pair)!;
      const g = genderExercise(src, pools);
      if (g) pass2.push(g);
    }
  }
  const builds = (lesson.exercises?.build ?? []).map((_, i) => buildExercise(lesson, i));
  const recalls = shuffle(items).map((it) => ({ uid: uid('recall'), kind: 'recall' as const, itemId: it.id }));
  q.push(...listens, ...shuffle(pass2), ...builds, ...recalls);

  // Note de grammaire : après le 1er exercice (non-intro) sur l'élément `after_item`
  if (lesson.grammar_note) {
    const after = lesson.grammar_note.after_item;
    const pos = q.findIndex((e) => e.kind !== 'intro' && 'itemId' in e && e.itemId === after);
    q.splice(pos >= 0 ? pos + 1 : q.length, 0, { uid: uid('grammar'), kind: 'grammar', lessonId });
  }

  // Dialogue : écoute, complète, joue le rôle
  const lines = lesson.dialogue?.lines ?? [];
  if (lines.length) {
    q.push({ uid: uid('dlg'), kind: 'dialogue_listen', lessonId });
    const fillable = lines.map((l, i) => ({ l, i })).filter(({ l }) => l.speaker !== lines[0].speaker);
    for (const { i } of shuffle(fillable).slice(0, 2)) {
      const correct = lines[i];
      const others = shuffle([...lesson.items, ...lines.filter((_, j) => j !== i)])
        .filter((x) => x.ar !== correct.ar && x.fr !== correct.fr)
        .filter((x, k, arr) => arr.findIndex((y) => y.ar === x.ar) === k)
        .slice(0, 2)
        .map((x) => x.id);
      q.push({ uid: uid('fill'), kind: 'dialogue_fill', lessonId, lineIndex: i, options: shuffle([correct.id, ...others]) });
    }
    q.push({ uid: uid('role'), kind: 'role_play', lessonId });
  }

  if (lesson.shadowing?.length) q.push({ uid: uid('shadow'), kind: 'shadowing', itemIds: lesson.shadowing.slice(0, 5) });
  return q;
}

/** Après une erreur : l'exercice revient 3 à 5 positions plus loin (nouvel ordre des options). */
export function retryOf(ex: Exercise): Exercise {
  const copy = { ...ex, uid: uid(ex.kind), attempt: attemptOf(ex) + 1 } as unknown as Exercise;
  if ('options' in copy) (copy as { options: string[] }).options = shuffle(copy.options);
  if (copy.kind === 'build') copy.tiles = shuffle(copy.tiles);
  return copy;
}

/** Séance de révision : mélange listen_choose, fr_to_ar_choose, recall, gender_switch. */
export function buildReviewQueue(itemIds: string[], learnedIds: string[]): Exercise[] {
  const learned = learnedIds.map((id) => ITEM_BY_ID.get(id)).filter(Boolean) as Item[];
  const pools = [learned, ITEMS];
  const kinds = ['listen_choose', 'fr_to_ar_choose', 'recall', 'recall'] as const;
  return shuffle(itemIds)
    .map((id, k) => {
      const it = ITEM_BY_ID.get(id);
      if (!it) return null;
      if (it.pair && k % 3 === 0) {
        const g = genderExercise(it, pools);
        if (g) return g;
      }
      const kind = kinds[k % kinds.length];
      return kind === 'recall' ? ({ uid: uid('recall'), kind, itemId: id } as Exercise) : choiceExercise(kind, it, pools);
    })
    .filter(Boolean) as Exercise[];
}
