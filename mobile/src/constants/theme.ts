export const palette = {
  canvas: "#F6EFE6",
  paper: "#FFF9F2",
  ink: "#15252A",
  muted: "#6E716A",
  line: "#E6D7C7",
  accent: "#D96B3B",
  accentSoft: "#F7C9AE",
  pine: "#214A41",
  pineSoft: "#D9E6E1",
  gold: "#D8A63A",
  goldSoft: "rgba(216, 166, 58, 0.15)",
  sky: "#8DB5D8",
  skySoft: "rgba(141, 181, 216, 0.15)",
  danger: "#AA4F48",
  dangerSoft: "rgba(170, 79, 72, 0.15)",
  overlay: "rgba(21, 37, 42, 0.5)",
};

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extrabold: "Inter_800ExtraBold",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
} as const;

export const radii = {
  sm: 8,
  md: 16,
  lg: 24,
  full: 999,
} as const;

export const typography = {
  screenTitle: { fontSize: 28, fontFamily: fonts.extrabold },
  sectionTitle: { fontSize: 18, fontFamily: fonts.bold },
  cardTitle: { fontSize: 16, fontFamily: fonts.bold },
  body: { fontSize: 15, fontFamily: fonts.regular, lineHeight: 22 },
  caption: { fontSize: 13, fontFamily: fonts.regular },
  captionBold: { fontSize: 13, fontFamily: fonts.semibold },
  eyebrow: { fontSize: 11, fontFamily: fonts.bold, letterSpacing: 2 },
};
