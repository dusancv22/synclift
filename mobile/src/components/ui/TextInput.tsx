import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
  type TextInputProps as RNTextInputProps,
} from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";

type TextInputProps = {
  label: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  value: string;
  onChangeText: (text: string) => void;
} & Pick<
  RNTextInputProps,
  | "autoCapitalize"
  | "autoComplete"
  | "autoCorrect"
  | "keyboardType"
  | "returnKeyType"
  | "secureTextEntry"
  | "maxLength"
  | "multiline"
  | "numberOfLines"
  | "editable"
  | "onSubmitEditing"
>;

export function TextInput({
  label,
  placeholder,
  hint,
  error,
  value,
  onChangeText,
  multiline,
  numberOfLines,
  ...rest
}: TextInputProps) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <RNTextInput
        style={[
          styles.input,
          focused && styles.inputFocused,
          hasError && styles.inputError,
          multiline && styles.inputMultiline,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline={multiline}
        numberOfLines={numberOfLines}
        textAlignVertical={multiline ? "top" : "center"}
        {...rest}
      />
      {hasError ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    color: palette.ink,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  input: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.ink,
  },
  inputFocused: {
    borderColor: palette.accent,
  },
  inputError: {
    borderColor: palette.danger,
  },
  inputMultiline: {
    minHeight: 100,
    paddingTop: 14,
  },
  hint: {
    color: palette.muted,
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  error: {
    color: palette.danger,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
});
