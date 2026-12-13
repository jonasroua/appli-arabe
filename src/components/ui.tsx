import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import type { Speakable } from '@/content';
import { play } from '@/lib/audio';
import { useProgress, Visibility } from '@/state/progress';
import { FONTS, useColors } from '@/theme';

export function visible(v: Visibility, revealed: boolean) {
  return v === 'always' || (v === 'after' && revealed);
}

/** Arabe (grand) + hébreu + latin, selon les réglages. `forceHe` : quand l'arabe seul est ambigu (§ 9). */
export function ArabicBlock({
  ar,
  he,
  lat,
  revealed = true,
  forceHe = false,
  size = 'l',
  align = 'center',
}: {
  ar: string;
  he: string;
  lat?: string;
  revealed?: boolean;
  forceHe?: boolean;
  size?: 'l' | 'm' | 's';
  align?: 'center' | 'right';
}) {
  const c = useColors();
  const { settings } = useProgress().state;
  const arSize = size === 'l' ? 34 : size === 'm' ? 26 : 20;
  const heSize = size === 'l' ? 21 : size === 'm' ? 18 : 15;
  const ta: TextStyle['textAlign'] = align === 'center' ? 'center' : 'right';
  const showAr = visible(settings.showAr, revealed);
  const showHe = forceHe || visible(settings.showHe, revealed) || !showAr;
  return (
    <View style={{ alignItems: align === 'center' ? 'center' : 'flex-end' }}>
      {showAr && (
        <Text style={{ fontFamily: FONTS.ar, fontSize: arSize, lineHeight: arSize * 1.7, color: c.text, writingDirection: 'rtl', textAlign: ta }}>
          {ar}
        </Text>
      )}
      {showHe && (
        <Text style={{ fontFamily: FONTS.he, fontSize: heSize, lineHeight: heSize * 1.5, color: c.primary, writingDirection: 'rtl', textAlign: ta }}>
          {he}
        </Text>
      )}
      {lat && visible(settings.showLat, revealed) && (
        <Text style={{ fontFamily: FONTS.fr, fontSize: heSize - 4, color: c.muted, fontStyle: 'italic', textAlign: ta }}>{lat}</Text>
      )}
    </View>
  );
}

export function AudioButtons({ s, compact = false }: { s: Speakable; compact?: boolean }) {
  const c = useColors();
  const btn: ViewStyle = {
    minWidth: compact ? 40 : 52,
    height: compact ? 40 : 52,
    borderRadius: 26,
    backgroundColor: c.chip,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  };
  return (
    <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center' }}>
      <Pressable accessibilityLabel="Écouter" style={btn} onPress={() => play(s)}>
        <Text style={{ fontSize: compact ? 18 : 22 }}>🔊</Text>
      </Pressable>
      <Pressable accessibilityLabel="Écouter lentement" style={btn} onPress={() => play(s, true)}>
        <Text style={{ fontSize: compact ? 18 : 22 }}>🐢</Text>
      </Pressable>
    </View>
  );
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'accent' | 'good' | 'bad';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const c = useColors();
  const bg = { primary: c.primary, secondary: c.chip, accent: c.accent, good: c.good, bad: c.bad }[kind];
  const fg = kind === 'secondary' ? c.text : '#FFFFFF';
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontFamily: FONTS.frBold, fontSize: 17 }}>{title}</Text>
    </Pressable>
  );
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim';

export function OptionCard({ state, onPress, children, disabled }: { state: OptionState; onPress: () => void; children: React.ReactNode; disabled?: boolean }) {
  const c = useColors();
  const border = state === 'selected' ? c.primary : state === 'correct' ? c.good : state === 'wrong' ? c.bad : c.border;
  const bg = state === 'correct' ? c.goodBg : state === 'wrong' ? c.badBg : c.card;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={{ borderWidth: 2, borderColor: border, backgroundColor: bg, borderRadius: 14, padding: 12, minHeight: 56, justifyContent: 'center', opacity: state === 'dim' ? 0.55 : 1 }}
    >
      {children}
    </Pressable>
  );
}

export function FrText({ children, style, bold }: { children: React.ReactNode; style?: TextStyle; bold?: boolean }) {
  const c = useColors();
  return <Text style={[{ fontFamily: bold ? FONTS.frBold : FONTS.fr, fontSize: 16, color: c.text, lineHeight: 23 }, style]}>{children}</Text>;
}

export function Label({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ fontFamily: FONTS.frBold, fontSize: 13, color: c.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>{children}</Text>;
}

/** Markdown très simple : **gras**, listes « - », paragraphes. */
export function SimpleMarkdown({ text }: { text: string }) {
  const c = useColors();
  const renderInline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') ? (
        <Text key={i} style={{ fontFamily: FONTS.frBold }}>
          {part.slice(2, -2)}
        </Text>
      ) : (
        <Text key={i}>{part}</Text>
      ),
    );
  return (
    <View style={{ gap: 6 }}>
      {text.split('\n').map((raw, i) => {
        if (!raw.trim()) return <View key={i} style={{ height: 4 }} />;
        const m = raw.match(/^(\s*)[-*]\s+(.*)$/);
        const nested = m ? m[1].length >= 2 : false;
        const body = m ? m[2] : raw.replace(/^\d+\.\s+/, (x) => x);
        return (
          <Text key={i} style={{ fontFamily: FONTS.fr, fontSize: 16, lineHeight: 25, color: c.text, writingDirection: 'ltr', textAlign: 'left', paddingLeft: m ? (nested ? 28 : 12) : 0 }}>
            {m ? (nested ? '◦ ' : '• ') : ''}
            {renderInline(body)}
          </Text>
        );
      })}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.card, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: c.border }, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  gap12: { gap: 12 },
});
