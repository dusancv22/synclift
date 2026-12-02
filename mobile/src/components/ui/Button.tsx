import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
  type TextStyle,
} from "react-native";

import { palette, fonts, radii, spacing } from "@/constants/theme";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  fullWidth = true,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const config = variantConfig[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        config.container,
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={config.loaderColor} />
      ) : (
        <Text style={[styles.label, config.label]}>{label}</Text>
      )}
    </Pressable>
  );
}

type VariantConfig = {
  container: ViewStyle;
  label: TextStyle;
  loaderColor: string;
};

const variantConfig: Record<ButtonVariant, VariantConfig> = {
  primary: {
    container: { backgroundColor: palette.accent },
    label: { color: "#FFFFFF" },
    loaderColor: "#FFFFFF",
  },
  secondary: {
    container: { backgroundColor: palette.pine },
    label: { color: "#FFFFFF" },
    loaderColor: "#FFFFFF",
  },
  outline: {
    container: {
      backgroundColor: palette.paper,
      borderWidth: 1,
      borderColor: palette.line,
    },
    label: { color: palette.ink },
    loaderColor: palette.ink,
  },
  danger: {
    container: { backgroundColor: palette.danger },
    label: { color: "#FFFFFF" },
    loaderColor: "#FFFFFF",
  },
  ghost: {
    container: { backgroundColor: "transparent" },
    label: { color: palette.accent },
    loaderColor: palette.accent,
  },
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  fullWidth: {
    width: "100%",
  },
  label: {
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.45,
  },
});
