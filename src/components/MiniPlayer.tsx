import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../constants/styles";
import { useAuth } from "../context/AuthContext";
import { useMusic } from "../context/MusicContext";

export default function MiniPlayer() {
  const { user } = useAuth();
  const { currentTrack, isPlaying, togglePlay, nextTrack, miniHidden } =
    useMusic();
  const insets = useSafeAreaInsets();

  if (!user || miniHidden) return null;

  return (
    <View
      style={[s.pill, { bottom: Math.max(insets.bottom, 12) + 8 }]}
      pointerEvents="box-none"
    >
      <Ionicons
        name={isPlaying ? "musical-notes" : "musical-note-outline"}
        size={14}
        color={colors.accent}
      />
      <Text style={s.title} numberOfLines={1}>
        {currentTrack.title}
      </Text>
      <Pressable style={s.btn} onPress={togglePlay} hitSlop={6}>
        <Ionicons
          name={isPlaying ? "pause" : "play"}
          size={16}
          color="#0b1220"
        />
      </Pressable>
      <Pressable style={s.btnGhost} onPress={nextTrack} hitSlop={6}>
        <Ionicons name="play-skip-forward" size={14} color={colors.text} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  pill: {
    position: "absolute",
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 6,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  title: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "600",
    maxWidth: 100,
    marginLeft: 6,
    marginRight: 8,
  },
  btn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  btnGhost: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
});
