export type Gender = 'm' | 'f' | null;

export interface Token {
  ar: string;
  he: string;
  fr: string;
}

export interface Item {
  id: string;
  ar: string;
  ar_tts: string;
  he: string;
  lat: string;
  fr: string;
  literal_fr?: string;
  gender?: Gender;
  speaker?: Gender;
  pair?: string;
  hebrew_link?: string;
  note_fr?: string;
  tokens: Token[];
  verified?: boolean;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  voice: 'm' | 'f';
  ar: string;
  ar_tts: string;
  he: string;
  lat: string;
  fr: string;
}

export interface BuildExercise {
  fr: string;
  answer_tokens: string[];
  extra_tokens?: string[];
  answer_he?: string;
}

export interface Lesson {
  id: string;
  title_fr: string;
  goal_fr?: string;
  items: Item[];
  grammar_note?: { title_fr: string; body_fr: string; after_item: string };
  dialogue?: { title_fr: string; lines: DialogueLine[] };
  exercises?: { build?: BuildExercise[] };
  shadowing?: string[];
  suggest_alphabet_group?: number;
}

export interface Unit {
  unit: number;
  title_fr: string;
  title_ar?: string;
  title_he?: string;
  description_fr?: string;
  lessons: Lesson[];
}

export interface Letter {
  id: string;
  letter: string;
  name_ar: string;
  name_he: string;
  name_lat: string;
  he_equiv: string;
  sound_fr: string;
  forms: { isolated: string; initial: string; medial: string; final: string };
  joins_next: boolean;
  tip_fr?: string;
  examples: { ar: string; he: string; fr: string; item_ref: string | null }[];
}

export interface Alphabet {
  title_fr: string;
  intro_fr: string;
  groups: { group: number; title_fr: string; unlock_after?: string; letters: Letter[] }[];
}

/** Tout ce qui peut être lu à voix haute : un élément ou une réplique de dialogue. */
export interface Speakable {
  id: string;
  ar_tts: string;
  voice: 'm' | 'f';
}
