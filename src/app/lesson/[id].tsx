import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Session, SessionSnapshot } from '@/components/Session';
import { Button, FrText } from '@/components/ui';
import { LESSON_BY_ID } from '@/content';
import { buildLessonQueue } from '@/lib/exercises';
import { useProgress } from '@/state/progress';
import { useColors } from '@/theme';

export default function LessonScreen() {
  const { id, reviewXp } = useLocalSearchParams<{ id: string; reviewXp?: string }>();
  const c = useColors();
  const { state, saveRun, finishLesson } = useProgress();
  const lesson = LESSON_BY_ID.get(id);

  // Reprend la leçon en cours si c'est la même, sinon en génère une nouvelle.
  const initial: SessionSnapshot = useMemo(() => {
    if (state.run && state.run.lessonId === id) return state.run;
    return { queue: buildLessonQueue(id), index: 0, results: {}, firstGrades: {}, xp: 0 };
  }, [id]);

  if (!lesson) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, gap: 12, justifyContent: 'center' }}>
        <FrText>Leçon introuvable.</FrText>
        <Button title="Retour" onPress={() => router.replace('/')} />
      </View>
    );
  }

  return (
    <Session
      initial={initial}
      onSave={(s) => saveRun({ lessonId: id, ...s })}
      onQuit={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onFinish={(s) => {
        const { xp } = finishLesson({ lessonId: id, ...s });
        const total = xp + Number(reviewXp ?? 0);
        router.replace({ pathname: '/summary', params: { xp: String(total), lesson: id } });
      }}
    />
  );
}
