import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { ScreenShell } from "@/components/ui/ScreenShell";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";
import {
  updateCurrentProfile,
  setCurrentProfileAvatar,
} from "@/features/auth/profile-data";
import { supabase } from "@/lib/supabase";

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

export function EditProfileScreen() {
  const router = useRouter();
  const { profile, user } = useAuthSession();

  const currentName =
    profile?.displayName ?? user?.email?.split("@")[0] ?? "";
  const displayName =
    profile?.displayName ?? user?.email?.split("@")[0] ?? "Athlete";
  const originalAvatarUrl = profile?.avatarUrl ?? null;

  /* Form state */
  const [name, setName] = useState(currentName);
  const [avatarUri, setAvatarUri] = useState<string | null>(originalAvatarUrl);
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const nameChanged = name !== currentName;
  const isDirty = nameChanged || avatarChanged;

  /* ─── Avatar actions ─── */

  async function handlePickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      setAvatarChanged(true);
      setAvatarError(null);
    }
  }

  function handleRemovePhoto() {
    Alert.alert("Remove Photo", "Remove your profile photo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setAvatarUri(null);
          setAvatarChanged(true);
          setAvatarError(null);
        },
      },
    ]);
  }

  /* ─── Upload helper ─── */

  async function uploadAvatar(): Promise<string | null> {
    if (!avatarUri || !user || !supabase) return null;

    // If the URI hasn't changed from the original URL, skip upload
    if (avatarUri === originalAvatarUrl) return avatarUri;

    const ext = (avatarUri.split(".").pop() ?? "jpg").toLowerCase();
    const filePath = `avatars/${user.id}.${ext}`;
    const contentType = getImageContentType(ext);

    const response = await fetch(avatarUri);
    const blob = await response.blob();

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, blob, { upsert: true, contentType });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(filePath);

    return publicUrl;
  }

  /* ─── Save ─── */

  async function handleSave() {
    setSaving(true);
    setAvatarError(null);

    try {
      // Save name if changed
      if (nameChanged) {
        await updateCurrentProfile({ displayName: name.trim() || null });
      }

      // Save avatar if changed
      if (avatarChanged) {
        if (avatarUri) {
          const publicUrl = await uploadAvatar();
          await setCurrentProfileAvatar(publicUrl);
        } else {
          // User removed their photo
          await setCurrentProfileAvatar(null);
        }
      }

      Alert.alert("Success", "Profile updated.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update profile.";
      if (avatarChanged && !nameChanged) {
        setAvatarError(message);
      } else {
        Alert.alert("Error", message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenShell
      title="Edit Profile"
      keyboardAware
      stickyFooter={
        isDirty ? (
          <StickyFooter>
            <Button
              label={saving ? "Saving..." : "Save Changes"}
              onPress={() => void handleSave()}
              loading={saving}
            />
          </StickyFooter>
        ) : undefined
      }
    >
      {/* Avatar section */}
      <View style={styles.avatarSection}>
        <Avatar uri={avatarUri} name={displayName} size="xl" />

        <View style={styles.avatarActions}>
          <Pressable onPress={() => void handlePickPhoto()}>
            <Text style={styles.changePhotoLabel}>
              {avatarUri ? "Change Photo" : "Add Photo"}
            </Text>
          </Pressable>
          {avatarUri ? (
            <>
              <Text style={styles.avatarDot}>{"\u00B7"}</Text>
              <Pressable onPress={handleRemovePhoto}>
                <Text style={styles.removePhotoLabel}>Remove</Text>
              </Pressable>
            </>
          ) : null}
        </View>

        {avatarError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{avatarError}</Text>
          </View>
        ) : null}
      </View>

      {/* Form fields */}
      <View style={styles.form}>
        <TextInput
          label="Display Name"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoCorrect={false}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  avatarSection: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  avatarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  changePhotoLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.accent,
  },
  removePhotoLabel: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: palette.danger,
  },
  avatarDot: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: palette.muted,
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
  form: {
    gap: spacing.xl,
  },
});
