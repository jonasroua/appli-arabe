import { useColorScheme } from 'react-native';

const light = {
  bg: '#FAF6EC',
  card: '#FFFFFF',
  text: '#2B2A24',
  muted: '#6F6B5E',
  border: '#E4DCC8',
  primary: '#5B6B2F', // vert olive
  primaryText: '#FFFFFF',
  accent: '#C8643B', // terracotta
  good: '#4E8A3E',
  goodBg: '#E4F1DC',
  bad: '#B8432F',
  badBg: '#F8E1DA',
  locked: '#CFC8B6',
  chip: '#F1EAD8',
};

const dark: typeof light = {
  bg: '#1B1C17',
  card: '#26281F',
  text: '#F1EDE1',
  muted: '#A8A392',
  border: '#3A3C30',
  primary: '#8FA14E',
  primaryText: '#16170F',
  accent: '#E08259',
  good: '#7DBA67',
  goodBg: '#22341C',
  bad: '#E3765F',
  badBg: '#3D221B',
  locked: '#4A4A3E',
  chip: '#31332A',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const FONTS = {
  ar: 'NotoNaskhArabic_400Regular',
  arBold: 'NotoNaskhArabic_700Bold',
  he: 'Rubik_400Regular',
  heMedium: 'Rubik_500Medium',
  fr: 'Rubik_400Regular', // Inter non installé : Rubik couvre aussi le latin (à changer si tu préfères Inter)
  frBold: 'Rubik_600SemiBold',
};
