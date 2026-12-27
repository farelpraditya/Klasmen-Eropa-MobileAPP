import { StyleSheet, Text, View } from "react-native";
import { colors } from "../constants/styles";

export default function BaruScreen() {
  return (
    <View style={s.container}>
      <Text style={s.title}>Baru </Text>
      <Text style={s.body}>klasemen Eropa.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  title: { color: colors.text, fontSize: 22, fontWeight: "bold" },
  body: { color: colors.muted, marginTop: 8 },
});
