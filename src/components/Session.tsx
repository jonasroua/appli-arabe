import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { attemptOf, Exercise, GRADED, retryOf } from '@/lib/exercises';
import { onFallback, stopAudio } from '@/lib/audio';
import type { ItemResult } from '@/state/progress';
import { FONTS, useColors } from '@/theme';
import { ExerciseView, Outcome } from './exercises';
import type { Grade } from '@/lib/srs';

export interface SessionSnapshot {
  queue: Exercise[];
  index: number;
  results: Record<string, ItemResult>;
  /** Note du 1er passage, par élément (pour les révisions). */
  firstGrades: Record<string, Grade>;
  xp: number;
}

export function Session({
  initial,
  onSave,
  onFinish,
  onQuit,
}: {
  initial: SessionSnapshot;
  onSave?: (s: SessionSnapshot) => void;
  onFinish: (s: SessionSnapshot) => void;
  onQuit: () => void;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [snap, setSnap] = useState<SessionSnapshot>(initial);
  const [fallback, setFallback] = useState(false);
  useEffect(() => onFallback(setFallback), []);
  useEffect(() => () => stopAudio(), []);

  const ex = snap.queue[snap.index];

  const complete = (o: Outcome) => {
    const queue = snap.queue.slice();
    const results = { ...snap.results };
    const firstGrades = { ...snap.firstGrades };
    let xp = snap.xp;
    const itemId = 'itemId' in ex ? ex.itemId : null;
    const att = attemptOf(ex);

    if (o.type === 'graded' && GRADED.includes(ex.kind)) {
      if (o.correct) xp += att === 0 ? 10 : 5;
      else {
        // L'exercice revient 3 à 5 positions plus loin
        const pos = Math.min(queue.length, snap.index + 3 + Math.floor(Math.random() * 3));
        queue.splice(pos, 0, retryOf(ex));
      }
      if (itemId) {
        const r = results[itemId] ?? { errors: 0 };
        results[itemId] = { ...r, errors: r.errors + (o.correct ? 0 : 1) };
        if (att === 0 && !firstGrades[itemId]) firstGrades[itemId] = o.correct ? 'good' : 'fail';
      }
    }
    if (o.type === 'recall' && itemId) {
      xp += o.grade === 'fail' ? 0 : 10;
      results[itemId] = { ...(results[itemId] ?? { errors: 0 }), recall: o.grade };
      if (!firstGrades[itemId]) firstGrades[itemId] = o.grade;
    }
    const next = { queue, index: snap.index + 1, results, firstGrades, xp };
    setSnap(next);
    if (next.index >= queue.length) onFinish(next);
    else onSave?.(next);
  };

  const pct = snap.queue.length ? snap.index / snap.queue.length : 0;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', flex: 1, paddingHorizontal: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityLabel="Quitter" onPress={onQuit} hitSlop={12} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 22, color: c.muted }}>✕</Text>
          </Pressable>
          <View style={{ flex: 1, height: 14, backgroundColor: c.chip, borderRadius: 7, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(pct * 100)}%`, height: '100%', backgroundColor: c.primary, borderRadius: 7 }} />
          </View>
          <Text style={{ fontFamily: FONTS.frBold, color: c.accent, minWidth: 54, textAlign: 'right' }}>{snap.xp} XP</Text>
        </View>
        {fallback && (
          <Text style={{ fontFamily: FONTS.fr, fontSize: 12, color: c.muted, textAlign: 'center' }}>
            ⚠️ Voix de secours (synthèse du téléphone) : les vrais fichiers audio ne sont pas encore générés.
          </Text>
        )}
        {ex && <ExerciseView key={ex.uid} ex={ex} onComplete={complete} />}
      </View>
    </View>
  );
}
