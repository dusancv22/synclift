import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { Button } from "@/components/ui/Button";
import { fonts, palette, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";

export function AccountSettingsScreen() {
  const { profile, user, isAdmin, signOut } = useAuthSession();

  const email = profile?.email ?? user?.email ?? "No email available";
  const roleLabel = isAdmin ? "Admin" : "Member";

  function handleSignOut() {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => void signOut(),
        },
      ],
    );
  }

  function handleDeleteAccount() {
    Alert.alert(
      "Not Available",
      "Account deletion is not yet available. Contact support.",
    );
  }

  return (
    <ScreenShell title="Account">
      {/* Identity */}
      <SectionCard title="Identity">
        <InfoRow label="Email" value={email} />
        <InfoRow label="Role" value={roleLabel} last />
      </SectionCard>

      {/* Session */}
      <SectionCard title="Session">
        <View style={styles.signOutWrap}>
          <Button
            label="Sign out"
            onPress={handleSignOut}
            variant="danger"
          />
        </View>
      </SectionCard>

      {/* Danger zone */}
      <SectionCard title="Danger Zone" tone="danger">
        <Pressable style={styles.dangerRow} onPress={handleDeleteAccount}>
          <Text style={styles.dangerLabel}>Delete Account</Text>
          <Text style={styles.dangerChevron}>{"\u203A"}</Text>
        </Pressable>
        <Text style={styles.dangerHint}>
          This action is permanent and cannot be undone.
        </Text>
      </SectionCard>
    </ScreenShell>
  );
}

/* ─── InfoRow ─── */

function InfoRow({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.ink,
  },
  infoValue: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.muted,
  },
  signOutWrap: {
    paddingVertical: spacing.xs,
  },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  dangerLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.paper,
  },
  dangerChevron: {
    fontSize: 20,
    color: palette.paper,
  },
  dangerHint: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: palette.accentSoft,
    paddingHorizontal: 4,
  },
});
