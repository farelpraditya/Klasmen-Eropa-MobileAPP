import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { pageStyles } from "../constants/pageStyles";
import { colors } from "../constants/styles";
import { teams } from "../data/standings";
import {
  cancelReminder,
  clearAllReminders,
  registerForPushNotificationsAsync,
  scheduleDailyStandingsDigest,
  scheduleInstantMatchAlert,
  scheduleMatchReminder,
} from "../lib/notificationService";

const sampleTeam = teams[0];

export default function NotifikasiScreen() {
  const [lastReminderId, setLastReminderId] = useState<string | null>(null);
  const [digestId, setDigestId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [pushToken, setPushToken] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    try {
      await action();
    } catch (error) {
      Alert.alert("Gagal", String(error));
    } finally {
      setBusy(null);
    }
  }

  async function handleInstant() {
    await run("instant", async () => {
      await scheduleInstantMatchAlert(sampleTeam.name, sampleTeam.id);
      Alert.alert(
        "Terkirim",
        `Notifikasi instan untuk ${sampleTeam.name} telah dipicu.`,
      );
    });
  }

  async function handleScheduleReminder() {
    await run("schedule", async () => {
      const id = await scheduleMatchReminder(sampleTeam.name, sampleTeam.id, 5);
      setLastReminderId(id);
      Alert.alert(
        "Dijadwalkan",
        `Pengingat ${sampleTeam.name} akan muncul dalam 5 detik.\nID: ${id}`,
      );
    });
  }

  async function handleCancelReminder() {
    if (!lastReminderId) {
      Alert.alert(
        "Tidak ada",
        "Belum ada pengingat terjadwal untuk dibatalkan.",
      );
      return;
    }
    await run("cancel", async () => {
      await cancelReminder(lastReminderId);
      Alert.alert("Misi Dibatalkan", "Pengingat terjadwal telah dibatalkan.");
      setLastReminderId(null);
    });
  }

  async function handleDailyDigest() {
    await run("daily", async () => {
      const id = await scheduleDailyStandingsDigest(7, 0);
      setDigestId(id);
      Alert.alert(
        "Alarm Harian Disetel",
        "Ringkasan klasemen akan dikirim setiap jam 07:00.",
      );
    });
  }

  async function handleClearAll() {
    await run("clear", async () => {
      await clearAllReminders();
      setLastReminderId(null);
      setDigestId(null);
      Alert.alert(
        "Tray Dibersihkan",
        "Semua pengingat terjadwal telah dihapus.",
      );
    });
  }

  async function handleRegister() {
    setRegistering(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (!token) {
        Alert.alert(
          "Belum Siap",
          "Pastikan kamu menjalankan aplikasi ini di perangkat fisik (bukan emulator) dan mengizinkan notifikasi.",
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
    Alert.alert("Disalin", "ExponentPushToken disalin ke clipboard.");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
    >
      <View style={{ marginBottom: 24 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: "bold" }}>
          Pusat Notifikasi
        </Text>
        <Text style={{ color: colors.muted, marginTop: 4, fontSize: 13 }}>
          Kelola pengingat lokal & daftarkan perangkat untuk notifikasi push
          jarak jauh.
        </Text>
      </View>

      <Section title="1. Pemberitahuan Lokal & Terjadwal" icon="alarm">
        <Row
          icon="flash"
          label={`Kirim notifikasi instan (${sampleTeam.name})`}
          loading={busy === "instant"}
          onPress={handleInstant}
        />
        <Row
          icon="time"
          label="Jadwalkan pengingat 5 detik"
          loading={busy === "schedule"}
          onPress={handleScheduleReminder}
        />
        <Row
          icon="close-circle"
          label="Batalkan pengingat terakhir"
          loading={busy === "cancel"}
          onPress={handleCancelReminder}
          disabled={!lastReminderId}
        />
        <Row
          icon="sunny"
          label="Setel alarm ringkasan harian (07:00)"
          loading={busy === "daily"}
          onPress={handleDailyDigest}
        />
        <Row
          icon="trash"
          label="Hapus semua pengingat & bersihkan tray"
          loading={busy === "clear"}
          onPress={handleClearAll}
        />
        {digestId ? (
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
            Alarm harian aktif (ID: {digestId.slice(0, 8)}…)
          </Text>
        ) : null}
      </Section>

      <Section title="2. Pendaftaran Token Push Jarak Jauh" icon="cloud-upload">
        <Pressable
          style={[pageStyles.button, { backgroundColor: colors.accent }]}
          onPress={handleRegister}
          disabled={registering}
        >
          {registering ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Ionicons name="finger-print" size={18} color={colors.background} />
          )}
          <Text style={[pageStyles.buttonText, { color: colors.background }]}>
            {registering
              ? "Mendaftarkan..."
              : "Daftarkan Perangkat & Ambil Token"}
          </Text>
        </Pressable>

        {pushToken ? (
          <View
            style={{
              backgroundColor: colors.cardAlt,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 14,
              marginTop: 8,
            }}
          >
            <Text
              style={{ color: colors.muted, fontSize: 11, marginBottom: 6 }}
            >
              ExponentPushToken Perangkat Ini
            </Text>
            <Text
              selectable
              style={{
                color: colors.text,
                fontSize: 12,
                fontFamily: "monospace",
              }}
            >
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
              <Ionicons name="copy" size={16} color={colors.accent} />
              <Text
                style={{
                  color: colors.accent,
                  marginLeft: 6,
                  fontWeight: "bold",
                }}
              >
                Salin Token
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
        <Ionicons name={icon} size={16} color={colors.accent} />
        <Text style={{ color: colors.text, fontWeight: "bold", marginLeft: 8 }}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  loading,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 10,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : (
        <Ionicons name={icon} size={18} color={colors.accent} />
      )}
      <Text style={{ color: colors.text, marginLeft: 10, fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}
