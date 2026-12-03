import { Text, TextInput } from "react-native";

import { textStyle } from "../theme/typography";

export function AppText({ variant = "bodyMd", style, ...props }) {
  return <Text {...props} style={[textStyle(variant), style]} />;
}

export function AppTextInput({ variant = "bodyMd", style, ...props }) {
  return <TextInput {...props} style={[textStyle(variant), style]} />;
}
