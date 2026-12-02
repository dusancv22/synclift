import YoutubePlayer from "react-native-youtube-iframe";
import { StyleSheet, View } from "react-native";

import { spacing } from "@/constants/theme";

export function YouTubeEmbed({ videoId }: { videoId: string }) {
  return (
    <View style={styles.videoWrapper}>
      <YoutubePlayer height={240} videoId={videoId} />
    </View>
  );
}

const styles = StyleSheet.create({
  videoWrapper: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: spacing.xs,
    aspectRatio: 16 / 9,
  },
});
