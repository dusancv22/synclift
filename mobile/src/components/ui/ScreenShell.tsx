import type { PropsWithChildren, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { palette, fonts, spacing, radii } from "@/constants/theme";

/* ─── ScreenShell ─── */

type ScreenShellProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  hero?: ReactNode;
  /** Render a pinned footer below the scroll area (e.g. CTA button). */
  stickyFooter?: ReactNode;
  /** Wrap content in KeyboardAvoidingView for form screens. */
  keyboardAware?: boolean;
}>;

export function ScreenShell({
  children,
  hero,
  subtitle,
  title,
  stickyFooter,
  keyboardAware,
}: ScreenShellProps) {
  const inner = (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>SYNC LIFT</Text>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {hero ? <View style={styles.hero}>{hero}</View> : null}
        <View style={styles.body}>{children}</View>
      </ScrollView>
      {stickyFooter ? (
        <View style={styles.stickyFooter}>{stickyFooter}</View>
      ) : null}
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
        >
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

/* ─── SectionCard ─── */

type SectionCardTone = "paper" | "pine" | "danger" | "gold";

export function SectionCard({
  children,
  title,
  tone = "paper",
}: PropsWithChildren<{ title: string; tone?: SectionCardTone }>) {
  const cardToneStyle =
    tone === "pine"
      ? styles.cardPine
      : tone === "danger"
        ? styles.cardDanger
        : tone === "gold"
          ? styles.cardGold
          : styles.cardPaper;

  const titleOnDark = tone === "pine" || tone === "danger";

  return (
    <View style={[styles.card, cardToneStyle]}>
      <Text
        style={[styles.cardTitle, titleOnDark ? styles.cardTitleLight : null]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/* ─── Pill ─── */

type PillTone = "accent" | "soft" | "pine" | "gold" | "danger" | "muted" | "sky";

export function Pill({
  label,
  tone = "accent",
}: {
  label: string;
  tone?: PillTone;
}) {
  const toneStyle = pillToneMap[tone];
  const textStyle = pillTextMap[tone];

  return (
    <View style={[styles.pill, toneStyle]}>
      <Text style={[styles.pillText, textStyle]}>{label}</Text>
    </View>
  );
}

const pillToneMap: Record<PillTone, object> = {
  accent: { backgroundColor: palette.accentSoft },
  soft: { backgroundColor: palette.accentSoft },
  pine: { backgroundColor: palette.pineSoft },
  gold: { backgroundColor: palette.goldSoft },
  danger: { backgroundColor: palette.dangerSoft },
  muted: { backgroundColor: palette.line },
  sky: { backgroundColor: palette.skySoft },
};

const pillTextMap: Record<PillTone, object> = {
  accent: { color: palette.accent },
  soft: { color: palette.ink },
  pine: { color: palette.pine },
  gold: { color: palette.gold },
  danger: { color: palette.danger },
  muted: { color: palette.muted },
  sky: { color: palette.sky },
};

/* ─── Styles ─── */

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 36,
    gap: spacing.lg,
  },
  header: {
    paddingTop: spacing.lg,
    gap: spacing.sm,
  },
  eyebrow: {
    color: palette.accent,
    fontSize: 11,
    fontFamily: fonts.bold,
    letterSpacing: 2,
  },
  title: {
    color: palette.ink,
    fontSize: 30,
    fontFamily: fonts.extrabold,
  },
  subtitle: {
    color: palette.muted,
    fontSize: 15,
    fontFamily: fonts.regular,
    lineHeight: 22,
    maxWidth: 560,
  },
  hero: {
    marginTop: spacing.xs,
  },
  body: {
    gap: 14,
  },
  stickyFooter: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing["2xl"],
    borderTopWidth: 1,
    borderTopColor: palette.line,
    backgroundColor: palette.canvas,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    gap: spacing.md,
  },
  cardPaper: {
    backgroundColor: palette.paper,
    borderColor: palette.line,
  },
  cardPine: {
    backgroundColor: palette.pine,
    borderColor: palette.pine,
  },
  cardDanger: {
    backgroundColor: palette.danger,
    borderColor: palette.danger,
  },
  cardGold: {
    backgroundColor: palette.goldSoft,
    borderColor: palette.gold,
  },
  cardTitle: {
    color: palette.ink,
    fontSize: 16,
    fontFamily: fonts.extrabold,
  },
  cardTitleLight: {
    color: palette.paper,
  },
  pill: {
    alignSelf: "flex-start",
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  pillText: {
    fontSize: 12,
    fontFamily: fonts.bold,
  },
});
