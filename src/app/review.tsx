import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Session, SessionSnapshot } from '@/components/Session';
import { Button, FrText } from '@/components/ui';
import { buildReviewQueue } from '@/lib/exercises';
import { dueCards, localDate } from '@/lib/srs';
import { useProgress } from '@/state/progress';
import { useColors } from '@/theme';

/** Échauffement : max 15 cartes dues, les plus en retard d'abord. */
export default function ReviewScreen() {
  const { then } = useLocalSearchParams<{ then?: string }>();
  const c = useColors();
  const { state, finishReview } = useProgress();
  const initial: SessionSnapshot = useMemo(() => {
    const due = dueCards(Object.values(state.cards), localDate(), 15).map((k) => k.id);
    return { queue: buildReviewQueue(due, Object.keys(state.cards)), index: 0, results: {}, firstGrades: {}, xp: 0 };
  }, []);

  if (!initial.queue.length) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, gap: 12, justifyContent: 'center' }}>
        <FrText>Rien à réviser pour l'instant 🎉</FrText>
        <Button title={then ? 'Passer à la leçon' : 'Retour'} onPress={() => router.replace(then ? `/lesson/${then}` : '/')} />
      </View>
    );
  }

  return (
    <Session
      initial={initial}
      onQuit={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onFinish={(s) => {
        const { xp } = finishReview(s.firstGrades, s.xp);
        if (then) router.replace({ pathname: '/lesson/[id]', params: { id: then, reviewXp: String(xp) } });
        else router.replace({ pathname: '/summary', params: { xp: String(xp) } });
      }}
    />
  );
}
