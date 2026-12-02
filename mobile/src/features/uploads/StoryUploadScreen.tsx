import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Button } from "@/components/ui/Button";
import { Pill, ScreenShell, SectionCard } from "@/components/ui/ScreenShell";
import { StickyFooter } from "@/components/ui/StickyFooter";
import { TextInput } from "@/components/ui/TextInput";
import { fonts, palette, radii, spacing } from "@/constants/theme";
import { useAuthSession } from "@/features/auth/AuthProvider";
import { requirePrimaryGroupId } from "@/features/groups/active-group-data";
import {
  createStoryUploadBatch,
  fetchStoryUploadBatches,
  fetchStoryUploadPolicy,
  finalizeStoryUploadBatch,
  type StoryUploadBatchSummary,
  type StoryUploadFileInput,
  type StoryUploadPolicy,
  updateStoryUploadPolicy,
} from "@/features/uploads/story-upload-data";
import { supabase } from "@/lib/supabase";

const devBypassEnabled =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

const WEEKDAYS = [
  { key: "Ponedeljak", label: "Monday" },
  { key: "Utorak", label: "Tuesday" },
  { key: "Sreda", label: "Wednesday" },
  { key: "Cetvrtak", label: "Thursday" },
  { key: "Petak", label: "Friday" },
  { key: "Subota", label: "Saturday" },
] as const;

type DayKey = (typeof WEEKDAYS)[number]["key"];

type SelectedAsset = {
  uri: string;
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
};

function getWeekStartIso() {
  const now = new Date();
  const utcDay = now.getUTCDay();
  const offset = utcDay === 0 ? -6 : 1 - utcDay;
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset),
  );
  return monday.toISOString().slice(0, 10);
}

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

function formatBatchDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Belgrade",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function statusTone(
  status: StoryUploadBatchSummary["status"],
): "pine" | "gold" | "danger" | "soft" {
  switch (status) {
    case "processed":
      return "pine";
    case "processing":
      return "gold";
    case "failed":
      return "danger";
    default:
      return "soft";
  }
}

export function StoryUploadScreen() {
  const { isAdmin, user } = useAuthSession();

  const [groupId, setGroupId] = useState<string | null>(null);
  const [policy, setPolicy] = useState<StoryUploadPolicy>("members_can_upload");
  const [policySaving, setPolicySaving] = useState(false);
  const [weekStart, setWeekStart] = useState(getWeekStartIso);
  const [notes, setNotes] = useState("");
  const [batches, setBatches] = useState<StoryUploadBatchSummary[]>([]);
  const [selected, setSelected] = useState<Partial<Record<DayKey, SelectedAsset>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCount = useMemo(
    () => WEEKDAYS.filter((day) => selected[day.key]).length,
    [selected],
  );

  const canUpload = isAdmin || policy === "members_can_upload";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const nextGroupId = await requirePrimaryGroupId();
      const [nextPolicy, nextBatches] = await Promise.all([
        fetchStoryUploadPolicy(nextGroupId),
        fetchStoryUploadBatches(nextGroupId),
      ]);
      setGroupId(nextGroupId);
      setPolicy(nextPolicy);
      setBatches(nextBatches);
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : "Unable to load screenshot uploads.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return undefined;
    }, [load]),
  );

  async function handlePick(dayKey: DayKey) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    setSelected((current) => ({
      ...current,
      [dayKey]: {
        uri: asset.uri,
        fileName: asset.fileName ?? `${dayKey}.jpg`,
        mimeType: asset.mimeType ?? null,
        fileSize: asset.fileSize ?? null,
      },
    }));
    setError(null);
  }

  function handleRemove(dayKey: DayKey) {
    setSelected((current) => {
      const next = { ...current };
      delete next[dayKey];
      return next;
    });
  }

  async function handlePolicyChange(nextPolicy: StoryUploadPolicy) {
    if (!groupId || nextPolicy === policy) {
      return;
    }

    setPolicySaving(true);
    try {
      const saved = await updateStoryUploadPolicy(groupId, nextPolicy);
      setPolicy(saved);
    } catch (nextError) {
      Alert.alert(
        "Unable to update policy",
        nextError instanceof Error ? nextError.message : "Please try again.",
      );
    } finally {
      setPolicySaving(false);
    }
  }

  async function uploadFiles(batchId: string): Promise<StoryUploadFileInput[]> {
    const files: StoryUploadFileInput[] = [];

    for (let index = 0; index < WEEKDAYS.length; index += 1) {
      const day = WEEKDAYS[index];
      const asset = selected[day.key];

      if (!asset) {
        throw new Error(`Missing screenshot for ${day.label}.`);
      }

      const inferredExtension =
        asset.fileName.split(".").pop()?.toLowerCase() ?? "jpg";
      const extension =
        inferredExtension === "png" || inferredExtension === "webp" || inferredExtension === "jpeg" || inferredExtension === "jpg"
          ? inferredExtension
          : "jpg";
      const contentType =
        asset.mimeType ?? getImageContentType(extension);
      const storagePath = `${user?.id ?? "dev-user"}/${batchId}/${String(index + 1).padStart(2, "0")}-${day.key}.${extension}`;

      if (!devBypassEnabled) {
        if (!supabase || !user) {
          throw new Error("A signed-in user session is required to upload screenshots.");
        }

        const response = await fetch(asset.uri);
        const blob = await response.blob();

        const { error: uploadError } = await supabase.storage
          .from("story-screenshots")
          .upload(storagePath, blob, {
            upsert: true,
            contentType,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }
      }

      files.push({
        storagePath,
        originalName: asset.fileName,
        mimeType: contentType,
        byteSize: asset.fileSize,
        dayHint: day.key,
        sortOrder: index + 1,
      });
    }

    return files;
  }

  async function handleSubmit() {
    if (!groupId) {
      setError("No active group is available for screenshot uploads.");
      return;
    }

    if (!canUpload) {
      setError("Only admins can upload screenshots for this group right now.");
      return;
    }

    if (selectedCount !== 6) {
      setError("Please select all six screenshots before uploading.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
      setError("Week start must be entered as YYYY-MM-DD.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const batchId = await createStoryUploadBatch(groupId, weekStart, notes);
      const files = await uploadFiles(batchId);
      await finalizeStoryUploadBatch(batchId, files);
      await load();
      setSelected({});
      setNotes("");
      Alert.alert(
        "Screenshots uploaded",
        "The screenshot batch is ready for OCR processing and admin review.",
      );
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : "Failed to upload story screenshots.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenShell
      title="Upload Stories"
      subtitle="Upload the six workout screenshots for the training week."
      stickyFooter={
        <StickyFooter>
          <Button
            label={saving ? "Uploading..." : "Upload for OCR"}
            onPress={() => void handleSubmit()}
            loading={saving}
            disabled={!canUpload || loading || policySaving}
          />
        </StickyFooter>
      }
    >
      {loading ? (
        <SectionCard title="Loading">
          <Text style={styles.mutedText}>Loading upload settings...</Text>
        </SectionCard>
      ) : null}

      {!loading && isAdmin ? (
        <SectionCard title="Upload Access">
          <Text style={styles.mutedText}>
            Decide whether only admins or all active group members can upload the weekly story screenshots.
          </Text>
          <View style={styles.policyRow}>
            <PolicyChip
              label="Members can upload"
              active={policy === "members_can_upload"}
              onPress={() => void handlePolicyChange("members_can_upload")}
              disabled={policySaving}
            />
            <PolicyChip
              label="Admins only"
              active={policy === "admins_only"}
              onPress={() => void handlePolicyChange("admins_only")}
              disabled={policySaving}
            />
          </View>
        </SectionCard>
      ) : null}

      {!loading && !canUpload ? (
        <SectionCard title="Uploads are admin-only" tone="gold">
          <Text style={styles.mutedText}>
            Your admin has limited screenshot uploads to admins for this group.
          </Text>
        </SectionCard>
      ) : null}

      {!loading ? (
        <SectionCard title="Batch Details">
          <TextInput
            label="Week Start"
            value={weekStart}
            onChangeText={setWeekStart}
            placeholder="2026-03-16"
            hint="Use the Monday date for the workout week."
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional context for the admin or OCR operator"
            hint="Optional"
            multiline
            numberOfLines={4}
          />
        </SectionCard>
      ) : null}

      {!loading ? (
        <SectionCard title={`Week Screenshots (${selectedCount}/6)`}>
          <Text style={styles.mutedText}>
            Add one screenshot per weekday, Monday through Saturday. These labels are used by the OCR pipeline.
          </Text>
          <View style={styles.dayList}>
            {WEEKDAYS.map((day) => {
              const asset = selected[day.key];
              return (
                <View key={day.key} style={styles.dayCard}>
                  <View style={styles.dayText}>
                    <Text style={styles.dayTitle}>{day.key}</Text>
                    <Text style={styles.daySubtitle}>{day.label}</Text>
                    <Text style={styles.fileLabel} numberOfLines={1}>
                      {asset?.fileName ?? "No screenshot selected"}
                    </Text>
                  </View>
                  <View style={styles.dayActions}>
                    <Button
                      label={asset ? "Replace" : "Choose"}
                      onPress={() => void handlePick(day.key)}
                      variant="outline"
                      fullWidth={false}
                      disabled={!canUpload || saving}
                    />
                    {asset ? (
                      <Button
                        label="Remove"
                        onPress={() => handleRemove(day.key)}
                        variant="ghost"
                        fullWidth={false}
                        disabled={!canUpload || saving}
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </SectionCard>
      ) : null}

      {error ? (
        <SectionCard title="Upload Error" tone="danger">
          <Text style={styles.errorText}>{error}</Text>
        </SectionCard>
      ) : null}

      {!loading ? (
        <SectionCard title="Recent Upload Batches">
          {batches.length === 0 ? (
            <Text style={styles.mutedText}>
              No screenshot uploads yet. The first uploaded batch will appear here.
            </Text>
          ) : (
            <View style={styles.batchList}>
              {batches.map((batch) => (
                <View key={batch.id} style={styles.batchCard}>
                  <View style={styles.batchHeader}>
                    <Text style={styles.batchTitle}>
                      Week of {formatBatchDate(batch.targetWeekStart)}
                    </Text>
                    <Pill
                      label={batch.status}
                      tone={statusTone(batch.status)}
                    />
                  </View>
                  <Text style={styles.batchMeta}>
                    {batch.uploadCount} screenshots · uploaded by {batch.uploaderLabel}
                  </Text>
                  <Text style={styles.batchMeta}>
                    {formatCreatedAt(batch.createdAt)}
                  </Text>
                  {batch.notes ? (
                    <Text style={styles.batchNotes}>{batch.notes}</Text>
                  ) : null}
                  {batch.linkedImportRunId ? (
                    <Text style={styles.batchImportLink}>
                      Linked OCR import: {batch.linkedImportRunId}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </SectionCard>
      ) : null}
    </ScreenShell>
  );
}

function PolicyChip({
  label,
  active,
  onPress,
  disabled,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.policyChip,
        active ? styles.policyChipActive : styles.policyChipInactive,
        disabled ? styles.policyChipDisabled : null,
      ]}
    >
      <Text
        style={[
          styles.policyChipText,
          active ? styles.policyChipTextActive : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: palette.muted,
    fontSize: 14,
    fontFamily: fonts.regular,
    lineHeight: 20,
  },
  errorText: {
    color: palette.paper,
    fontSize: 14,
    fontFamily: fonts.semibold,
    lineHeight: 20,
  },
  policyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  policyChip: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
  },
  policyChipActive: {
    backgroundColor: palette.pine,
    borderColor: palette.pine,
  },
  policyChipInactive: {
    backgroundColor: palette.paper,
    borderColor: palette.line,
  },
  policyChipDisabled: {
    opacity: 0.5,
  },
  policyChipText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: palette.ink,
  },
  policyChipTextActive: {
    color: palette.paper,
  },
  dayList: {
    gap: spacing.sm,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: palette.canvas,
  },
  dayText: {
    gap: 4,
  },
  dayTitle: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  daySubtitle: {
    color: palette.muted,
    fontSize: 13,
    fontFamily: fonts.medium,
  },
  fileLabel: {
    color: palette.ink,
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  dayActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  batchList: {
    gap: spacing.sm,
  },
  batchCard: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: palette.canvas,
  },
  batchHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  batchTitle: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.bold,
    flex: 1,
  },
  batchMeta: {
    color: palette.muted,
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  batchNotes: {
    color: palette.ink,
    fontSize: 13,
    fontFamily: fonts.regular,
    lineHeight: 18,
    marginTop: 2,
  },
  batchImportLink: {
    color: palette.accent,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
});
