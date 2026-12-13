import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LESSONS, UNITS } from '@/content';
import { Button, Card, FrText } from '@/components/ui';
import { dueCards, localDate } from '@/lib/srs';
import { currentStreak, useProgress } from '@/state/progress';
import { FONTS, useColors } from '@/theme';

export default function Home() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state, isUnlocked, nextLessonId, forceUnlock } = useProgress();
  const [askUnlock, setAskUnlock] = useState<string | null>(null);
  const today = localDate();
  const due = dueCards(Object.values(state.cards), today);
  const next = nextLessonId();
  const streak = currentStreak(state.streak, today);
  const xpToday = state.xpByDay[today] ?? 0;
  const mastered = Object.values(state.cards).filter((k) => k.interval_days >= 21).length;

  const start = () => {
    if (due.length) router.push({ pathname: '/review', params: next ? { then: next } : {} });
    else if (next) router.push(`/lesson/${next}`);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontFamily: FONTS.ar, fontSize: 26, color: c.primary }}>مرحبا!</Text>
            <Text style={{ fontFamily: FONTS.frBold, fontSize: 22, color: c.text }}>Arabe parlé</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stat label="série" value={`🔥 ${streak}`} />
            <Stat label="aujourd'hui" value={`${xpToday} XP`} />
          </View>
        </View>

        <Card style={{ gap: 10 }}>
          <FrText style={{ color: c.muted }}>
            {due.length ? `${due.length} révision${due.length > 1 ? 's' : ''} à faire` : 'Aucune révision due'}
            {next ? ` · puis ${LESSONS.find((l) => l.id === next)?.title_fr}` : ''}
          </FrText>
          <Button title={state.run ? 'Reprendre la séance' : 'Commencer la séance'} onPress={start} disabled={!due.length && !next} />
          <FrText style={{ color: c.muted, fontSize: 13 }}>
            {Object.keys(state.cards).length} éléments appris · {mastered} maîtrisés (≥ 21 j)
          </FrText>
        </Card>

        {UNITS.map((u) => (
          <View key={u.unit} style={{ gap: 10 }}>
            <View style={{ backgroundColor: c.primary, borderRadius: 16, padding: 14 }}>
              <Text style={{ fontFamily: FONTS.frBold, color: c.primaryText, fontSize: 13, opacity: 0.85 }}>UNITÉ {u.unit}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontFamily: FONTS.frBold, color: c.primaryText, fontSize: 20 }}>{u.title_fr}</Text>
                {u.title_ar && <Text style={{ fontFamily: FONTS.ar, color: c.primaryText, fontSize: 22 }}>{u.title_ar}</Text>}
              </View>
              {u.description_fr && <Text style={{ fontFamily: FONTS.fr, color: c.primaryText, fontSize: 14, opacity: 0.9 }}>{u.description_fr}</Text>}
            </View>
            {u.lessons.map((l, i) => {
              const done = state.completedLessons.includes(l.id);
              const open = isUnlocked(l.id);
              const current = l.id === next;
              const offset = [0, 40, 70, 40, 0][i % 5];
              return (
                <View key={l.id} style={{ alignItems: 'center' }}>
                  <Pressable
                    onPress={() => (open ? router.push(`/lesson/${l.id}`) : setAskUnlock(askUnlock === l.id ? null : l.id))}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginLeft: offset, minHeight: 64 }}
                  >
                    <View
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        backgroundColor: done ? c.good : open ? (current ? c.accent : c.primary) : c.locked,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderBottomWidth: 5,
                        borderColor: 'rgba(0,0,0,0.18)',
                      }}
                    >
                      <Text style={{ fontSize: 24 }}>{done ? '✓' : open ? '★' : '🔒'}</Text>
                    </View>
                    <View style={{ width: 170 }}>
                      <Text style={{ fontFamily: FONTS.frBold, color: open ? c.text : c.muted, fontSize: 15 }}>{l.title_fr}</Text>
                      {current && <Text style={{ fontFamily: FONTS.fr, color: c.accent, fontSize: 13 }}>À faire maintenant</Text>}
                    </View>
                  </Pressable>
                  {askUnlock === l.id && (
                    <Button
                      title="Débloquer quand même"
                      kind="secondary"
                      style={{ marginTop: 6 }}
                      onPress={() => {
                        forceUnlock(l.id);
                        setAskUnlock(null);
                      }}
                    />
                  )}
                </View>
              );
            })}
          </View>
        ))}
        <FrText style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>Contenu écrit par une IA, pas encore relu par un locuteur natif.</FrText>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const c = useColors();
  return (
    <View style={{ backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', borderWidth: 1, borderColor: c.border }}>
      <Text style={{ fontFamily: FONTS.frBold, fontSize: 16, color: c.text }}>{value}</Text>
      <Text style={{ fontFamily: FONTS.fr, fontSize: 11, color: c.muted }}>{label}</Text>
    </View>
  );
}
