import { isLoaded, useFonts } from 'expo-font';

const fontFamily = 'Pretendard';
const fontFiles = {
  [fontFamily]: require('../../assets/fonts/PretendardVariable.ttf'),
};

const typography = {
  display: { fontSize: 36, fontWeight: '700' },
  heading: { fontSize: 24, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400' },
  bodyBold: { fontSize: 16, fontWeight: '700' },
  caption: { fontSize: 13, fontWeight: '400' },
  captionBold: { fontSize: 13, fontWeight: '600' },
};

export function useAppFonts() {
  return useFonts(fontFiles);
}

export function textStyle(variant = 'body') {
  const variantStyle = typography[variant] ?? typography.body;
  return isLoaded(fontFamily) ? { ...variantStyle, fontFamily } : variantStyle;
}
