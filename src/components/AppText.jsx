import { Text, TextInput } from "react-native";

import { textStyle } from "../theme/typography";

//미리 정의한 글꼴 스타일 적용하기 위해서 만든 컴포넌트

export function AppText({ variant = "bodyMd", style, ...props }) {
  return <Text {...props} style={[textStyle(variant), style]} />;
}

export function AppTextInput({ variant = "bodyMd", style, ...props }) {
  return <TextInput {...props} style={[textStyle(variant), style]} />;
}
