import { Image, StyleSheet, Text, View, type ImageStyle, type ViewStyle } from "react-native";

import { palette, fonts, radii } from "@/constants/theme";

type AvatarSize = "sm" | "md" | "lg" | "xl";

type AvatarProps = {
  uri?: string | null;
  name: string;
  size?: AvatarSize;
};

const sizeMap: Record<AvatarSize, number> = {
  sm: 32,
  md: 44,
  lg: 64,
  xl: 96,
};

const fontSizeMap: Record<AvatarSize, number> = {
  sm: 13,
  md: 16,
  lg: 24,
  xl: 36,
};

/** Pick a deterministic background color from the name. */
function initialsColor(name: string): string {
  const colors = [
    palette.accentSoft,
    palette.pineSoft,
    palette.goldSoft,
    palette.skySoft,
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length]!;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]![0]!.toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function Avatar({ uri, name, size = "md" }: AvatarProps) {
  const dim = sizeMap[size];
  const baseDim = { width: dim, height: dim, borderRadius: radii.full };
  const imageSizeStyle: ImageStyle = baseDim;
  const viewSizeStyle: ViewStyle = baseDim;

  if (uri) {
    return <Image source={{ uri }} style={[styles.image, imageSizeStyle]} />;
  }

  return (
    <View
      style={[styles.fallback, viewSizeStyle, { backgroundColor: initialsColor(name) }]}
    >
      <Text style={[styles.initials, { fontSize: fontSizeMap[size] }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    overflow: "hidden",
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontFamily: fonts.bold,
    color: palette.ink,
  },
});
