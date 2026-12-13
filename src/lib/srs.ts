// SM-2 simplifié (SPEC § 8). Les dates sont des dates LOCALES au format AAAA-MM-JJ.

export type Grade = 'fail' | 'hard' | 'good' | 'easy';

export interface Card {
  id: string;
  interval_days: number;
  ease: number;
  due_date: string;
  reps: number;
  lapses: number;
}

export function localDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + Math.round(days));
  return localDate(dt);
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000);
}

export function newCard(id: string, today = localDate()): Card {
  return { id, interval_days: 0, ease: 2.5, due_date: today, reps: 0, lapses: 0 };
}

export function review(card: Card, grade: Grade, today = localDate()): Card {
  let { interval_days: interval, ease, reps, lapses } = card;
  switch (grade) {
    case 'fail':
      reps = 0;
      interval = 0;
      ease = Math.max(1.3, ease - 0.2);
      lapses += 1;
      break;
    case 'hard':
      interval = Math.max(1, interval * 1.2);
      ease = Math.max(1.3, ease - 0.15);
      reps += 1;
      break;
    case 'good':
    case 'easy': {
      let next = reps === 0 ? 1 : reps === 1 ? 3 : interval * ease;
      if (grade === 'easy') {
        next *= 1.3;
        ease += 0.15;
      }
      interval = next;
      reps += 1;
      break;
    }
  }
  interval = Math.round(interval * 10) / 10;
  return { id: card.id, interval_days: interval, ease: Math.round(ease * 100) / 100, reps, lapses, due_date: addDays(today, interval) };
}

export function isDue(card: Card, today = localDate()): boolean {
  return card.due_date <= today;
}

/** Plus en retard d'abord, max `limit`. */
export function dueCards(cards: Card[], today = localDate(), limit = 15): Card[] {
  return cards.filter((c) => isDue(c, today)).sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0)).slice(0, limit);
}

export const GRADE_LABEL: Record<Grade, string> = {
  fail: '❌ Raté',
  hard: '😐 Difficile',
  good: '✅ Bon',
  easy: '⚡ Facile',
};

const ORDER: Grade[] = ['fail', 'hard', 'good', 'easy'];
export function minGrade(a: Grade, b: Grade): Grade {
  return ORDER.indexOf(a) < ORDER.indexOf(b) ? a : b;
}
