import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { colors } from "../constants/styles";
import { registerForPushNotificationsAsync } from "../lib/notificationService";
import {
  checkCompletedUclMatchdays,
  checkFavoriteRankingChanges,
  getFavoriteTeamIds,
} from "../lib/urclubNotificationMonitor";
import { fetchTeams } from "../services/footballService";

export default function NotifikasiScreen() {
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadFavorites = async () => {
      const ids = await getFavoriteTeamIds();
      if (mounted) setFavoriteCount(ids.length);
    };
    void loadFavorites();
    return () => {
      mounted = false;
    };
  }, []);

  async function runAction(
    key: string,
    action: () => Promise<void>,
    success: string,
  ) {
    setBusy(key);
    try {
      await action();
      Alert.alert("Berhasil", success);
    } catch (error) {
      Alert.alert("Gagal", String(error));
    } finally {
      setBusy(null);
    }
  }

  async function handleTestMatchday() {
    await runAction(
      "matchday",
      checkCompletedUclMatchdays,
      "Pemeriksaan status Matchday UCL selesai dijalankan. Notifikasi hanya muncul jika ada Matchday yang seluruh pertandingannya FINISHED dan belum pernah diberitahukan.",
    );
  }

  async function handleTestFavorite() {
    await runAction(
      "favorite",
      async () => {
        const latest = await fetchTeams("ucl");
        if (!latest.length) throw new Error("Data klasemen UCL kosong.");
        await checkFavoriteRankingChanges(latest);
      },
      "Pemeriksaan peringkat tim favorit selesai. Notifikasi hanya muncul jika posisi berubah dibandingkan snapshot sebelumnya.",
    );
  }

  async function handleRegister() {
    setRegistering(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (!token) {
        Alert.alert(
          "Belum siap",
          "Pastikan menggunakan perangkat fisik dan izinkan notifikasi.",
        );
        return;
      }
      setPushToken(token);
    } finally {
      setRegistering(false);
    }
  }

  async function handleCopyToken() {
    if (!pushToken) return;
    await Clipboard.setStringAsync(pushToken);
    Alert.alert("Disalin", "Expo Push Token disalin.");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
    >
      <View style={{ marginBottom: 22 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: "bold" }}>
          Pusat Notifikasi
        </Text>
        <Text style={{ color: colors.muted, marginTop: 5, fontSize: 13 }}>
          Ikuti penyelesaian Matchday dan perubahan peringkat tim favorit di
          UEFA Champions League.
        </Text>
      </View>

      <Section title="PEMBERITAHUAN PERTANDINGAN" icon="trophy">
        <InfoRow
          icon="calendar-outline"
          title="Matchday UCL selesai"
          description="Pemberitahuan ketika seluruh pertandingan dalam satu Matchday telah selesai."
        />
        <ActionRow
          label="Periksa status Matchday sekarang"
          icon="refresh"
          loading={busy === "matchday"}
          onPress={handleTestMatchday}
        />
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
          Pemantauan otomatis setiap 6 jam ketika aplikasi aktif.
        </Text>
      </Section>

      <Section title="PERINGKAT TIM FAVORIT" icon="star">
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <Ionicons name="heart" size={20} color={colors.accent} />
          <Text
            style={{
              color: colors.text,
              fontWeight: "bold",
              fontSize: 16,
              marginLeft: 9,
            }}
          >
            {favoriteCount} klub ditambahkan
          </Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>
          Kelola klub favorit langsung dari halaman detail klub. Buka klub dari
          tabel klasemen, lalu tekan tombol Tambah ke Favorit. URCLUB akan
          memantau perubahan peringkat klub favorit UCL.
        </Text>
        <ActionRow
          label="Periksa perubahan peringkat sekarang"
          icon="trending-up"
          loading={busy === "favorite"}
          onPress={handleTestFavorite}
        />
      </Section>

      <Section title="PENGELOLAAN NOTIFIKASI" icon="settings">
        <Pressable
          onPress={handleRegister}
          disabled={registering}
          style={{
            backgroundColor: colors.accent,
            borderRadius: 10,
            padding: 13,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {registering ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Ionicons
              name="phone-portrait-outline"
              size={18}
              color={colors.background}
            />
          )}
          <Text
            style={{
              color: colors.background,
              fontWeight: "bold",
              marginLeft: 8,
            }}
          >
            {registering
              ? "Mendaftarkan perangkat..."
              : "Daftarkan perangkat untuk push"}
          </Text>
        </Pressable>
        {pushToken ? (
          <View
            style={{
              backgroundColor: colors.cardAlt,
              borderRadius: 10,
              padding: 12,
              marginTop: 10,
            }}
          >
            <Text selectable style={{ color: colors.text, fontSize: 11 }}>
              {pushToken}
            </Text>
            <Pressable
              onPress={handleCopyToken}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 10,
              }}
            >
              <Ionicons name="copy-outline" color={colors.accent} size={16} />
              <Text style={{ color: colors.accent, marginLeft: 6 }}>
                Salin token
              </Text>
            </Pressable>
          </View>
        ) : null}
      </Section>
    </ScrollView>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 16,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}
      >
        <Ionicons name={icon} size={17} color={colors.accent} />
        <Text
          style={{
            color: colors.text,
            fontWeight: "bold",
            marginLeft: 8,
            fontSize: 12,
          }}
        >
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function InfoRow({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: 12,
      }}
    >
      <Ionicons name={icon} size={19} color={colors.accent} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={{ color: colors.text, fontWeight: "600" }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>
          {description}
        </Text>
      </View>
    </View>
  );
}

function ActionRow({
  label,
  icon,
  loading,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 11,
        opacity: loading ? 0.6 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : (
        <Ionicons name={icon} size={18} color={colors.accent} />
      )}
      <Text
        style={{
          color: colors.text,
          marginLeft: 10,
          fontSize: 13,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
