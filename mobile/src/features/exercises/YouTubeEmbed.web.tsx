import { StyleSheet, View } from "react-native";

import { spacing } from "@/constants/theme";

export function YouTubeEmbed({ videoId }: { videoId: string }) {
  return (
    <View style={styles.videoWrapper}>
      <iframe
        src={`https://www.youtube.com/embed/${videoId}`}
        style={
          {
            border: 0,
            borderRadius: 12,
            width: "100%",
            height: "100%",
          } as any
        }
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </View>
  );
}

const styles = StyleSheet.create({
  videoWrapper: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: spacing.xs,
    aspectRatio: 16 / 9,
    width: "100%",
    backgroundColor: "#000",
  },
});
