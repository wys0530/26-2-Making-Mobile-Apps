import { Text, TextInput } from 'react-native';

import { textStyle } from '../theme/typography';

export function AppText({ variant = 'body', style, ...props }) {
  return <Text {...props} style={[textStyle(variant), style]} />;
}

export function AppTextInput({ variant = 'body', style, ...props }) {
  return <TextInput {...props} style={[textStyle(variant), style]} />;
}
