import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { setCurrentProfileAvatar } from "@/features/auth/profile-data";
import { useAuthSession } from "@/features/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

export function AvatarUploadScreen() {
  const router = useRouter();
  const { profile, user } = useAuthSession();
  const displayName = profile?.displayName ?? "?";

  const [imageUri, setImageUri] = useState<string | null>(
    profile?.avatarUrl ?? null,
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function getImageContentType(extension: string) {
    switch (extension.toLowerCase()) {
      case "jpg":
      case "jpeg":
        return "image/jpeg";
      case "png":
        return "image/png";
      case "webp":
        return "image/webp";
      default:
        return "image/jpeg";
    }
  }

  async function handlePick() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setError(null);
    }
  }

  async function handleSave() {
    if (!imageUri || !user || !supabase) {
      handleSkip();
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const ext = (imageUri.split(".").pop() ?? "jpg").toLowerCase();
      const filePath = `avatars/${user.id}.${ext}`;
      const contentType = getImageContentType(ext);

      const response = await fetch(imageUri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, blob, {
          upsert: true,
          contentType,
        });

      if (uploadError) {
        setError(uploadError.message);
        setUploading(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      await setCurrentProfileAvatar(publicUrl);

      setUploading(false);
      router.replace("/(auth)/welcome" as any);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
      setUploading(false);
    }
  }

  function handleSkip() {
    router.replace("/(auth)/welcome" as any);
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Step indicator */}
        <View style={styles.stepRow}>
          <Text style={styles.stepText}>Step 2 of 3</Text>
          <View style={styles.stepTrack}>
            <View style={[styles.stepDot, styles.stepDotDone]} />
            <View style={[styles.stepDot, styles.stepDotActive]} />
            <View style={styles.stepDot} />
          </View>
        </View>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>SYNC LIFT</Text>
          <Text style={styles.title}>Add a photo</Text>
          <Text style={styles.subtitle}>
            Help your group recognize you. You can always change this later in
            your profile.
          </Text>
        </View>

        {/* Avatar preview */}
        <View style={styles.avatarSection}>
          <Avatar uri={imageUri} name={displayName} size="xl" />

          <View style={styles.avatarActions}>
            <Button
              label={imageUri ? "Change photo" : "Choose photo"}
              onPress={() => void handlePick()}
              variant="outline"
              fullWidth={false}
            />
            {imageUri ? (
              <Button
                label="Remove"
                onPress={() => setImageUri(null)}
                variant="ghost"
                fullWidth={false}
              />
            ) : null}
          </View>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        {imageUri ? (
          <Button
            label="Save & continue"
            onPress={() => void handleSave()}
            loading={uploading}
          />
        ) : (
          <Button
            label="Skip for now"
            onPress={handleSkip}
            variant="outline"
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing["2xl"],
  },
  stepRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  stepText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: palette.muted,
  },
  stepTrack: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stepDot: {
    width: 32,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: palette.line,
  },
  stepDotActive: {
    backgroundColor: palette.accent,
  },
  stepDotDone: {
    backgroundColor: palette.pine,
  },
  header: {
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 2,
    color: palette.accent,
  },
  title: {
    fontSize: 28,
    fontFamily: fonts.extrabold,
    color: palette.ink,
  },
  subtitle: {
    fontSize: 15,
    color: palette.muted,
    lineHeight: 22,
    fontFamily: fonts.regular,
  },
  avatarSection: {
    alignItems: "center",
    gap: spacing.lg,
  },
  avatarActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  errorCard: {
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.danger,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing["3xl"],
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
});
