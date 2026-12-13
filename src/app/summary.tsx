import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, FrText } from '@/components/ui';
import { LESSON_BY_ID, ALPHABET } from '@/content';
import { addDays, localDate } from '@/lib/srs';
import { currentStreak, useProgress } from '@/state/progress';
import { FONTS, useColors } from '@/theme';

export default function Summary() {
  const { xp, lesson } = useLocalSearchParams<{ xp?: string; lesson?: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { state } = useProgress();
  const today = localDate();
  const tomorrow = addDays(today, 1);
  const dueTomorrow = Object.values(state.cards).filter((k) => k.due_date <= tomorrow).length;
  const l = lesson ? LESSON_BY_ID.get(lesson) : undefined;
  const alpha = l?.suggest_alphabet_group ? ALPHABET.groups.find((g) => g.group === l.suggest_alphabet_group) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16, paddingHorizontal: 16 }}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', flex: 1, gap: 16 }}>
        <Text style={{ fontSize: 56, textAlign: 'center' }}>🎉</Text>
        <Text style={{ fontFamily: FONTS.frBold, fontSize: 26, color: c.text, textAlign: 'center' }}>{l ? 'Leçon terminée !' : 'Révision terminée !'}</Text>
        {l && <FrText style={{ textAlign: 'center', color: c.muted }}>{l.title_fr}</FrText>}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: FONTS.frBold, fontSize: 24, color: c.accent }}>+{xp ?? 0}</Text>
            <FrText style={{ color: c.muted }}>XP</FrText>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: FONTS.frBold, fontSize: 24, color: c.accent }}>🔥 {currentStreak(state.streak, today)}</Text>
            <FrText style={{ color: c.muted }}>jours de suite</FrText>
          </Card>
        </View>
        <Card>
          <FrText>
            📅 Demain : <Text style={{ fontFamily: FONTS.frBold }}>{dueTomorrow}</Text> élément{dueTomorrow > 1 ? 's' : ''} à revoir.
          </FrText>
        </Card>
        {alpha && (
          <Card>
            <FrText>🔤 Suggestion : Alphabet, {alpha.title_fr} (module bientôt disponible).</FrText>
          </Card>
        )}
        <View style={{ flex: 1 }} />
        <Button title="Retour à l'accueil" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}
