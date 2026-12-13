import { NotoNaskhArabic_400Regular, NotoNaskhArabic_700Bold } from '@expo-google-fonts/noto-naskh-arabic';
import { Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold } from '@expo-google-fonts/rubik';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CONTENT_ERRORS } from '@/content';
import { ProgressProvider, useProgress } from '@/state/progress';
import { useColors } from '@/theme';

function Gate({ children }: { children: React.ReactNode }) {
  const { ready } = useProgress();
  const c = useColors();
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return <>{children}</>;
}

export default function RootLayout() {
  const c = useColors();
  const [loaded] = useFonts({ NotoNaskhArabic_400Regular, NotoNaskhArabic_700Bold, Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold });

  if (CONTENT_ERRORS.length) {
    return (
      <ScrollView style={{ flex: 1, padding: 24, backgroundColor: '#fff' }}>
        <Text style={{ fontSize: 20, fontWeight: '700', color: '#B8432F', marginBottom: 12 }}>Contenu invalide</Text>
        {CONTENT_ERRORS.map((e) => (
          <Text key={e} style={{ fontSize: 15, marginBottom: 6 }}>
            • {e}
          </Text>
        ))}
      </ScrollView>
    );
  }
  if (!loaded) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <Gate>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
        </Gate>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
