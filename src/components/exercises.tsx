import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import {
  ITEM_BY_ID,
  ITEMS,
  Item,
  LESSON_BY_ID,
  TOKEN_HE,
  speakableOfItem,
  speakableOfLine,
} from '@/content';
import type { Exercise } from '@/lib/exercises';
import { textOf } from '@/lib/exercises';
import { play, stopAudio } from '@/lib/audio';
import { GRADE_LABEL, Grade } from '@/lib/srs';
import { useProgress } from '@/state/progress';
import { FONTS, useColors } from '@/theme';
import { ArabicBlock, AudioButtons, Button, Card, FrText, Label, OptionCard, OptionState, SimpleMarkdown } from './ui';

export type Outcome = { type: 'graded'; correct: boolean } | { type: 'recall'; grade: Grade } | { type: 'done' };

interface Props<E> {
  ex: E;
  onComplete: (o: Outcome) => void;
}

const sameArExists = (it: Item) => ITEMS.some((o) => o.id !== it.id && o.ar === it.ar);

function useAutoplay(id: string | null, enabled = true) {
  const { settings } = useProgress().state;
  useEffect(() => {
    if (!id || !enabled || !settings.autoplay) return;
    const it = ITEM_BY_ID.get(id);
    if (it) play(speakableOfItem(it), settings.slowDefault);
    return () => stopAudio();
  }, [id, enabled]);
}

/** Bandeau du bas : Vérifier → retour vert/rouge → Continuer. */
function Footer({
  canCheck,
  checked,
  correct,
  onCheck,
  onContinue,
  correction,
  checkLabel = 'Vérifier',
}: {
  canCheck: boolean;
  checked: boolean;
  correct: boolean;
  onCheck: () => void;
  onContinue: () => void;
  correction?: React.ReactNode;
  checkLabel?: string;
}) {
  const c = useColors();
  if (!checked) return <Button title={checkLabel} onPress={onCheck} disabled={!canCheck} />;
  return (
    <View style={{ backgroundColor: correct ? c.goodBg : c.badBg, borderRadius: 16, padding: 14, gap: 10 }}>
      <Text style={{ fontFamily: FONTS.frBold, fontSize: 18, color: correct ? c.good : c.bad }}>
        {correct ? 'Bravo ! ✓' : 'Pas tout à fait. Voici la bonne réponse :'}
      </Text>
      {!correct && correction}
      {!correct && <FrText style={{ color: c.muted, fontSize: 14 }}>Pas de souci, cet exercice reviendra un peu plus tard.</FrText>}
      <Button title="Continuer" kind={correct ? 'good' : 'bad'} onPress={onContinue} />
    </View>
  );
}

function GenderTag({ it }: { it: Item }) {
  const c = useColors();
  if (!it.gender) return null;
  return (
    <Text style={{ alignSelf: 'center', fontFamily: FONTS.frBold, fontSize: 13, color: c.accent, backgroundColor: c.chip, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' }}>
      {it.gender === 'm' ? '♂ à un homme' : '♀ à une femme'}
    </Text>
  );
}

// ---------------------------------------------------------------- intro
export function IntroEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'intro' }>>) {
  const c = useColors();
  const it = ITEM_BY_ID.get(ex.itemId)!;
  useAutoplay(it.id);
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Nouveau</Label>
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <ArabicBlock ar={it.ar} he={it.he} lat={it.lat} forceHe={sameArExists(it)} />
          <AudioButtons s={speakableOfItem(it)} />
          <FrText bold style={{ fontSize: 19, textAlign: 'center' }}>
            {it.fr}
          </FrText>
          <GenderTag it={it} />
          {it.literal_fr && <FrText style={{ color: c.muted, fontStyle: 'italic' }}>Mot à mot : {it.literal_fr}</FrText>}
        </Card>
        {it.tokens.length > 1 && (
          <Card style={{ gap: 8 }}>
            <Label>Mot à mot</Label>
            <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 }}>
              {it.tokens.map((t, i) => (
                <View key={i} style={{ backgroundColor: c.chip, borderRadius: 12, padding: 8, alignItems: 'center', minWidth: 70 }}>
                  <Text style={{ fontFamily: FONTS.ar, fontSize: 20, color: c.text }}>{t.ar}</Text>
                  <Text style={{ fontFamily: FONTS.he, fontSize: 15, color: c.primary }}>{t.he}</Text>
                  <Text style={{ fontFamily: FONTS.fr, fontSize: 13, color: c.muted }}>{t.fr}</Text>
                </View>
              ))}
            </View>
          </Card>
        )}
        {it.hebrew_link && (
          <Card style={{ borderColor: c.accent, borderWidth: 2, gap: 4 }}>
            <Text style={{ fontFamily: FONTS.frBold, color: c.accent, fontSize: 15 }}>🔗 Le pont avec l'hébreu</Text>
            <FrText>{it.hebrew_link}</FrText>
          </Card>
        )}
        {it.note_fr && (
          <Card style={{ gap: 4 }}>
            <Text style={{ fontFamily: FONTS.frBold, color: c.muted, fontSize: 14 }}>📝 Note</Text>
            <FrText>{it.note_fr}</FrText>
          </Card>
        )}
      </ScrollView>
      <Button title="Suivant" onPress={() => onComplete({ type: 'done' })} />
    </View>
  );
}

// ---------------------------------------------------------------- QCM (lis / écoute / traduis)
export function ChoiceEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'read_choose' | 'listen_choose' | 'fr_to_ar_choose' }>>) {
  const c = useColors();
  const it = ITEM_BY_ID.get(ex.itemId)!;
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const opts = ex.options.map((id) => ITEM_BY_ID.get(id)!).filter(Boolean);
  const optsShareAr = new Set(opts.map((o) => o.ar)).size < opts.length;
  useAutoplay(it.id, ex.kind !== 'fr_to_ar_choose');
  const correct = sel === it.id;

  const check = () => {
    setChecked(true);
    if (ex.kind === 'fr_to_ar_choose' || sel !== it.id) play(speakableOfItem(it));
  };
  const stateOf = (id: string): OptionState => {
    if (!checked) return sel === id ? 'selected' : 'idle';
    if (id === it.id) return 'correct';
    if (id === sel) return 'wrong';
    return 'dim';
  };

  const title = { read_choose: 'Lis et choisis le sens', listen_choose: 'Écoute et choisis le sens', fr_to_ar_choose: 'Traduis en arabe' }[ex.kind];

  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>{title}</Label>
        <Card style={{ alignItems: 'center', gap: 10 }}>
          {ex.kind === 'read_choose' && <ArabicBlock ar={it.ar} he={it.he} lat={it.lat} revealed={checked} forceHe={sameArExists(it)} />}
          {ex.kind === 'listen_choose' && (
            <>
              <Pressable onPress={() => play(speakableOfItem(it))} style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 40 }}>🔊</Text>
              </Pressable>
              <Pressable onPress={() => play(speakableOfItem(it), true)}>
                <Text style={{ fontSize: 15, color: c.muted, fontFamily: FONTS.fr }}>🐢 plus lentement</Text>
              </Pressable>
              {checked && <ArabicBlock ar={it.ar} he={it.he} lat={it.lat} size="m" />}
            </>
          )}
          {ex.kind === 'fr_to_ar_choose' && (
            <FrText bold style={{ fontSize: 20, textAlign: 'center' }}>
              {it.fr}
            </FrText>
          )}
          {ex.kind !== 'listen_choose' && <AudioButtons s={speakableOfItem(it)} compact />}
        </Card>
        <View style={{ gap: 10 }}>
          {opts.map((o) => (
            <OptionCard key={o.id} state={stateOf(o.id)} disabled={checked} onPress={() => setSel(o.id)}>
              {ex.kind === 'fr_to_ar_choose' ? (
                <ArabicBlock ar={o.ar} he={o.he} lat={o.lat} size="s" forceHe={optsShareAr} revealed={checked} />
              ) : (
                <FrText style={{ fontSize: 17 }}>{o.fr}</FrText>
              )}
            </OptionCard>
          ))}
        </View>
      </ScrollView>
      <Footer
        canCheck={!!sel}
        checked={checked}
        correct={correct}
        onCheck={check}
        onContinue={() => onComplete({ type: 'graded', correct })}
        correction={
          <View style={{ gap: 4 }}>
            <ArabicBlock ar={it.ar} he={it.he} size="s" forceHe />
            <FrText>{it.fr}</FrText>
          </View>
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------- Homme ↔ Femme
export function GenderEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'gender_switch' }>>) {
  const src = ITEM_BY_ID.get(ex.itemId)!;
  const target = ITEM_BY_ID.get(ex.target)!;
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = sel === target.id;
  // `gender` = à qui on parle ; `speaker` = qui parle (ex. منيح / منيحة).
  const byGender = !!target.gender;
  const fem = (target.gender ?? target.speaker) === 'f';
  const prompt = byGender ? (fem ? '♀ Dis-le à une femme :' : '♂ Dis-le à un homme :') : fem ? '♀ Si c’est une femme qui parle :' : '♂ Si c’est un homme qui parle :';
  useAutoplay(src.id);
  const stateOf = (id: string): OptionState => (!checked ? (sel === id ? 'selected' : 'idle') : id === target.id ? 'correct' : id === sel ? 'wrong' : 'dim');
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Homme ↔ Femme</Label>
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <FrText bold style={{ fontSize: 19 }}>{prompt}</FrText>
          <ArabicBlock ar={src.ar} he={src.he} lat={src.lat} size="m" forceHe />
          <FrText style={{ textAlign: 'center' }}>{src.fr}</FrText>
        </Card>
        <View style={{ gap: 10 }}>
          {ex.options.map((id) => {
            const o = ITEM_BY_ID.get(id)!;
            return (
              <OptionCard key={id} state={stateOf(id)} disabled={checked} onPress={() => setSel(id)}>
                <ArabicBlock ar={o.ar} he={o.he} lat={o.lat} size="s" forceHe />
              </OptionCard>
            );
          })}
        </View>
      </ScrollView>
      <Footer
        canCheck={!!sel}
        checked={checked}
        correct={correct}
        onCheck={() => {
          setChecked(true);
          play(speakableOfItem(target));
        }}
        onContinue={() => onComplete({ type: 'graded', correct })}
        correction={<ArabicBlock ar={target.ar} he={target.he} size="s" forceHe />}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Construis la phrase
export function BuildEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'build' }>>) {
  const c = useColors();
  const b = LESSON_BY_ID.get(ex.lessonId)!.exercises!.build![ex.index];
  const heWords = b.answer_he?.split(/\s+/);
  const heOf = (ar: string) => {
    const k = b.answer_tokens.indexOf(ar);
    if (heWords && heWords.length === b.answer_tokens.length && k >= 0) return heWords[k];
    return TOKEN_HE.get(ar) ?? '';
  };
  const tiles = useMemo(() => ex.tiles.map((ar, i) => ({ key: i, ar, he: heOf(ar) })), [ex.uid]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const answer = placed.map((k) => tiles[k].ar);
  const correct = answer.join(' ') === b.answer_tokens.join(' ');

  const Tile = ({ t, onPress, dim }: { t: (typeof tiles)[number]; onPress?: () => void; dim?: boolean }) => (
    <Pressable
      onPress={onPress}
      disabled={checked || !onPress}
      style={{ backgroundColor: dim ? c.chip : c.card, borderColor: c.border, borderWidth: 2, borderBottomWidth: 4, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 12, alignItems: 'center', minWidth: 56, opacity: dim ? 0.3 : 1 }}
    >
      <Text style={{ fontFamily: FONTS.ar, fontSize: 22, color: c.text }}>{t.ar}</Text>
      <Text style={{ fontFamily: FONTS.he, fontSize: 14, color: c.primary }}>{t.he}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Construis la phrase</Label>
        <Card>
          <FrText bold style={{ fontSize: 19, textAlign: 'center' }}>
            {b.fr}
          </FrText>
        </Card>
        {/* Zone réponse : de droite à gauche */}
        <View style={{ minHeight: 84, borderBottomWidth: 2, borderColor: c.border, flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, paddingVertical: 8 }}>
          {placed.map((k) => (
            <Tile key={k} t={tiles[k]} onPress={() => setPlaced(placed.filter((x) => x !== k))} />
          ))}
        </View>
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {tiles.map((t) => (placed.includes(t.key) ? <Tile key={t.key} t={t} dim /> : <Tile key={t.key} t={t} onPress={() => setPlaced([...placed, t.key])} />))}
        </View>
      </ScrollView>
      <Footer
        canCheck={placed.length > 0}
        checked={checked}
        correct={correct}
        onCheck={() => setChecked(true)}
        onContinue={() => onComplete({ type: 'graded', correct })}
        correction={<ArabicBlock ar={b.answer_tokens.join(' ')} he={b.answer_he ?? b.answer_tokens.map(heOf).join(' ')} size="s" forceHe />}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Rappel actif
export function RecallEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'recall' }>>) {
  const c = useColors();
  const it = ITEM_BY_ID.get(ex.itemId)!;
  const [shown, setShown] = useState(false);
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Rappel actif</Label>
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <FrText style={{ color: c.muted }}>Dis-le en arabe, dans ta tête ou à voix haute :</FrText>
          <FrText bold style={{ fontSize: 21, textAlign: 'center' }}>
            {it.fr}
          </FrText>
        </Card>
        {shown && (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <ArabicBlock ar={it.ar} he={it.he} lat={it.lat} forceHe />
            <AudioButtons s={speakableOfItem(it)} />
          </Card>
        )}
      </ScrollView>
      {!shown ? (
        <Button
          title="Voir la réponse"
          onPress={() => {
            setShown(true);
            play(speakableOfItem(it));
          }}
        />
      ) : (
        <View style={{ gap: 8 }}>
          <FrText style={{ textAlign: 'center', color: c.muted }}>Comment ça s'est passé ?</FrText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['fail', 'hard', 'good', 'easy'] as Grade[]).map((g) => (
              <Button key={g} title={GRADE_LABEL[g]} kind={g === 'fail' ? 'bad' : g === 'hard' ? 'secondary' : g === 'good' ? 'good' : 'primary'} style={{ flex: 1, paddingHorizontal: 4 }} onPress={() => onComplete({ type: 'recall', grade: g })} />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Note de grammaire
export function GrammarEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'grammar' }>>) {
  const c = useColors();
  const g = LESSON_BY_ID.get(ex.lessonId)!.grammar_note!;
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>💡 Note</Label>
        <Card style={{ gap: 10, borderColor: c.accent, borderWidth: 2 }}>
          <FrText bold style={{ fontSize: 20 }}>
            {g.title_fr}
          </FrText>
          <SimpleMarkdown text={g.body_fr} />
        </Card>
      </ScrollView>
      <Button title="Compris" onPress={() => onComplete({ type: 'done' })} />
    </View>
  );
}

// ---------------------------------------------------------------- Dialogue
function DialogueLines({ lessonId, maskIndex, revealUpTo, showFr = true }: { lessonId: string; maskIndex?: number; revealUpTo?: number; showFr?: boolean }) {
  const c = useColors();
  const d = LESSON_BY_ID.get(lessonId)!.dialogue!;
  const first = d.lines[0].speaker;
  return (
    <View style={{ gap: 10 }}>
      {d.lines.map((l, i) => {
        if (revealUpTo !== undefined && i > revealUpTo) return null;
        const isA = l.speaker === first;
        const masked = i === maskIndex;
        return (
          <Pressable key={l.id} onPress={() => !masked && play(speakableOfLine(l))} style={{ alignSelf: isA ? 'flex-start' : 'flex-end', maxWidth: '88%' }}>
            <View style={{ backgroundColor: isA ? c.card : c.chip, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: masked ? c.accent : c.border, minWidth: 140 }}>
              <Text style={{ fontFamily: FONTS.frBold, fontSize: 12, color: c.muted }}>
                {l.speaker} {l.voice === 'f' ? '♀' : '♂'} {masked ? '' : '🔊'}
              </Text>
              {masked ? (
                <Text style={{ fontSize: 26, color: c.accent, textAlign: 'center' }}>…</Text>
              ) : (
                <>
                  <ArabicBlock ar={l.ar} he={l.he} lat={l.lat} size="s" align="right" />
                  {showFr && <FrText style={{ fontSize: 14, color: c.muted }}>{l.fr}</FrText>}
                </>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

async function playLines(lessonId: string, from = 0, cancelled: () => boolean = () => false) {
  const d = LESSON_BY_ID.get(lessonId)!.dialogue!;
  for (let i = from; i < d.lines.length; i++) {
    if (cancelled()) return;
    await play(speakableOfLine(d.lines[i]));
    await new Promise((r) => setTimeout(r, 400));
  }
}

export function DialogueListenEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'dialogue_listen' }>>) {
  const d = LESSON_BY_ID.get(ex.lessonId)!.dialogue!;
  const cancel = useRef(false);
  useEffect(() => () => {
    cancel.current = true;
    stopAudio();
  }, []);
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Dialogue : {d.title_fr}</Label>
        <Button title="▶ Écouter tout le dialogue" kind="secondary" onPress={() => playLines(ex.lessonId, 0, () => cancel.current)} />
        <DialogueLines lessonId={ex.lessonId} />
      </ScrollView>
      <Button title="Continuer" onPress={() => onComplete({ type: 'done' })} />
    </View>
  );
}

export function DialogueFillEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'dialogue_fill' }>>) {
  const d = LESSON_BY_ID.get(ex.lessonId)!.dialogue!;
  const line = d.lines[ex.lineIndex];
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = sel === line.id;
  const stateOf = (id: string): OptionState => (!checked ? (sel === id ? 'selected' : 'idle') : id === line.id ? 'correct' : id === sel ? 'wrong' : 'dim');
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Complète le dialogue</Label>
        <DialogueLines lessonId={ex.lessonId} maskIndex={checked ? undefined : ex.lineIndex} />
        <View style={{ gap: 10 }}>
          {ex.options.map((id) => {
            const o = textOf(id)!;
            return (
              <OptionCard key={id} state={stateOf(id)} disabled={checked} onPress={() => setSel(id)}>
                <ArabicBlock ar={o.ar} he={o.he} size="s" />
              </OptionCard>
            );
          })}
        </View>
      </ScrollView>
      <Footer
        canCheck={!!sel}
        checked={checked}
        correct={correct}
        onCheck={() => {
          setChecked(true);
          play(speakableOfLine(line));
        }}
        onContinue={() => onComplete({ type: 'graded', correct })}
        correction={<ArabicBlock ar={line.ar} he={line.he} size="s" forceHe />}
      />
    </View>
  );
}

export function RolePlayEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'role_play' }>>) {
  const c = useColors();
  const d = LESSON_BY_ID.get(ex.lessonId)!.dialogue!;
  const first = d.lines[0].speaker;
  const me = d.lines.find((l) => l.speaker !== first)?.speaker ?? 'B';
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const line = d.lines[step];
  const mine = line?.speaker === me;
  useEffect(() => {
    if (line && !mine) play(speakableOfLine(line));
  }, [step]);
  const next = () => {
    if (step + 1 >= d.lines.length) onComplete({ type: 'done' });
    else {
      setStep(step + 1);
      setRevealed(false);
    }
  };
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>Joue le rôle de {me}</Label>
        <DialogueLines lessonId={ex.lessonId} revealUpTo={mine && !revealed ? step - 1 : step} />
        {mine && !revealed && (
          <Card style={{ borderColor: c.accent, borderWidth: 2, gap: 6 }}>
            <FrText bold>🎙️ À toi ! Dis à voix haute :</FrText>
            <FrText style={{ fontSize: 18 }}>« {line.fr} »</FrText>
          </Card>
        )}
      </ScrollView>
      {mine && !revealed ? (
        <Button
          title="Révéler"
          onPress={() => {
            setRevealed(true);
            play(speakableOfLine(line));
          }}
        />
      ) : (
        <Button title={step + 1 >= d.lines.length ? 'Terminer le dialogue' : 'Suivant'} onPress={next} />
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Shadowing
export function ShadowingEx({ ex, onComplete }: Props<Extract<Exercise, { kind: 'shadowing' }>>) {
  const c = useColors();
  const [k, setK] = useState(0);
  const [phase, setPhase] = useState<string>('…');
  const [runId, setRunId] = useState(0);
  const it = ITEM_BY_ID.get(ex.itemIds[k])!;

  useEffect(() => {
    let cancelled = false;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const passes: { slow: boolean; label: string }[] = [
        { slow: true, label: '1/3 lent' },
        { slow: false, label: '2/3 normal' },
        { slow: false, label: '3/3 normal' },
      ];
      for (const p of passes) {
        if (cancelled) return;
        setPhase(`🎧 Écoute (${p.label})`);
        const dur = await play(speakableOfItem(it), p.slow);
        if (cancelled) return;
        setPhase('🗣️ À toi, répète à voix haute !');
        await sleep(Math.max(1500, dur * 1500));
      }
      if (!cancelled) setPhase('✓ Bien joué');
    })();
    return () => {
      cancelled = true;
      stopAudio();
    };
  }, [k, runId]);

  const last = k + 1 >= ex.itemIds.length;
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
        <Label>
          Répète après moi · {k + 1}/{ex.itemIds.length}
        </Label>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <ArabicBlock ar={it.ar} he={it.he} lat={it.lat} forceHe={sameArExists(it)} />
          <FrText style={{ textAlign: 'center' }}>{it.fr}</FrText>
          <Text style={{ fontFamily: FONTS.frBold, fontSize: 18, color: c.accent }}>{phase}</Text>
        </Card>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="↻ Rejouer" kind="secondary" style={{ flex: 1 }} onPress={() => setRunId(runId + 1)} />
        <Button title={last ? 'Terminer' : 'Phrase suivante'} style={{ flex: 2 }} onPress={() => (last ? onComplete({ type: 'done' }) : setK(k + 1))} />
      </View>
    </View>
  );
}

export function ExerciseView({ ex, onComplete }: { ex: Exercise; onComplete: (o: Outcome) => void }) {
  switch (ex.kind) {
    case 'intro':
      return <IntroEx ex={ex} onComplete={onComplete} />;
    case 'read_choose':
    case 'listen_choose':
    case 'fr_to_ar_choose':
      return <ChoiceEx ex={ex} onComplete={onComplete} />;
    case 'gender_switch':
      return <GenderEx ex={ex} onComplete={onComplete} />;
    case 'build':
      return <BuildEx ex={ex} onComplete={onComplete} />;
    case 'recall':
      return <RecallEx ex={ex} onComplete={onComplete} />;
    case 'grammar':
      return <GrammarEx ex={ex} onComplete={onComplete} />;
    case 'dialogue_listen':
      return <DialogueListenEx ex={ex} onComplete={onComplete} />;
    case 'dialogue_fill':
      return <DialogueFillEx ex={ex} onComplete={onComplete} />;
    case 'role_play':
      return <RolePlayEx ex={ex} onComplete={onComplete} />;
    case 'shadowing':
      return <ShadowingEx ex={ex} onComplete={onComplete} />;
  }
}
