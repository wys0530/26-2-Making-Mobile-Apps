import { isLoaded, useFonts } from "expo-font";

const fontFamily = "Pretendard";
const fontFiles = {
  [fontFamily]: require("../../assets/fonts/PretendardVariable.ttf"),
  Jua: require("../../assets/fonts/Jua-Regular.ttf"),
  NanumRoundBold: require("../../assets/fonts/NanumSquareRoundB.ttf"),
};

const typography = {
  display: { fontSize: 36, fontWeight: "700" },
  heading: { fontSize: 24, fontWeight: "700" },
  bodyXs: { fontSize: 12, fontWeight: "500" },
  bodySm: { fontSize: 14, fontWeight: "500" },
  bodyMd: { fontSize: 16, fontWeight: "500" },
  bodyLg: { fontSize: 18, fontWeight: "500" },
  bodyXsBold: { fontSize: 12, fontWeight: "700" },
  bodySmBold: { fontSize: 14, fontWeight: "700" },
  bodyMdBold: { fontSize: 16, fontWeight: "700" },
  bodyLgBold: { fontSize: 18, fontWeight: "700" },
  caption: { fontSize: 13, fontWeight: "400" },
  captionBold: { fontSize: 13, fontWeight: "600" },
};

export function useAppFonts() {
  return useFonts(fontFiles);
}

export function textStyle(variant = "body") {
  const variantStyle = typography[variant] ?? typography.bodyMd; //지정한 variant의 스타일 조회. 해당 키 없으면 기본값으로 bodyMd 사용함
  return isLoaded(fontFamily) ? { ...variantStyle, fontFamily } : variantStyle; //Pregendard 로딩 전에는 크기, 굵기만 적용하고, 로딩된 후에는 글꼴도 적용함.
}
