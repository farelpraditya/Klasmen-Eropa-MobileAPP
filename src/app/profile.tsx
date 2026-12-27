
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import CameraCapture from "../components/CameraCapture";
import { colors } from "../constants/styles";
import { useAuth } from "../context/AuthContext";
import { useMusic } from "../context/MusicContext";
import { useProfile } from "../context/ProfileContext";

type Mode = "profile" | "camera" | "preview";

export default function ProfileScreen() {
  const { user } = useAuth();
  const { photoUri, savePhoto, removePhoto } = useProfile();
  const { setMiniHidden } = useMusic();

  const [mode, setMode] = useState<Mode>("profile");
  const [captured, setCaptured] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const metadataName = user?.user_metadata?.display_name;

  const displayName =
    (typeof metadataName === "string" && metadataName.trim()) ||
    user?.email ||
    "Pengguna";

  // Menyembunyikan MiniPlayer ketika kamera atau preview aktif.
  useEffect(() => {
    setMiniHidden(mode !== "profile");

    return () => {
      setMiniHidden(false);
    };
  }, [mode, setMiniHidden]);

  function handleCaptured(uri: string) {
    setCaptured(uri);
    setMode("preview");
  }

  // Menyimpan foto profil.
  async function handleUsePhoto() {
    if (!captured || saving) return;

    setSaving(true);

    try {
      await savePhoto(captured);

      setCaptured(null);
      setMode("profile");
    } catch (err) {
      console.error("Failed to save profile photo:", err);

      Alert.alert(
        "Gagal",
        "Foto profil tidak dapat disimpan. Silakan coba lagi.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Mengambil ulang foto.
  function handleRetake() {
    if (saving) return;

    setCaptured(null);
    setMode("camera");
  }

  // Membatalkan penghapusan foto jika terjadi kesalahan.
  async function confirmRemove() {
    try {
      await removePhoto();
    } catch (err) {
      console.error("Failed to remove profile photo:", err);

      Alert.alert(
        "Gagal",
        "Foto profil tidak dapat dihapus. Silakan coba lagi.",
      );
    }
  }

  function handleRemove() {
    Alert.alert("Hapus foto?", "Foto profil akan dihapus.", [
      {
        text: "Batal",
        style: "cancel",
      },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          void confirmRemove();
        },
      },
    ]);
  }

  // Halaman kamera.
  if (mode === "camera") {
    return (
      <CameraCapture
        onCaptured={handleCaptured}
        onCancel={() => setMode("profile")}
      />
    );
  }

  // Halaman preview foto.
  if (mode === "preview" && captured) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <Image
          source={{ uri: captured }}
          style={{ flex: 1 }}
          resizeMode="contain"
        />

        <View style={s.previewBar}>
          <Pressable
            style={s.ghostBtn}
            onPress={handleRetake}
            disabled={saving}
          >
            <Text style={s.ghostText}>Ulangi</Text>
          </Pressable>

          <Pressable
            style={[s.primaryBtn, { opacity: saving ? 0.5 : 1 }]}
            onPress={handleUsePhoto}
            disabled={saving}
          >
            <Text style={s.primaryText}>
              {saving ? "Menyimpan..." : "Pakai Foto Ini"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Halaman profil utama.
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20 }}
    >
      <View style={s.header}>
        <View style={s.avatarWrap}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={s.avatar} />
          ) : (
            <Ionicons name="person" size={64} color={colors.muted} />
          )}
        </View>

        <Text style={s.name}>{displayName}</Text>
        <Text style={s.email}>{user?.email}</Text>

        <Pressable
          style={s.primaryBtn}
          onPress={() => setMode("camera")}
        >
          <Ionicons name="camera" size={18} color="#0b1220" />

          <Text style={[s.primaryText, { marginLeft: 8 }]}>
            {photoUri ? "Ganti Foto Profil" : "Pasang Foto Profil"}
          </Text>
        </Pressable>

        {photoUri && (
          <Pressable onPress={handleRemove}>
            <Text style={s.removeText}>Hapus foto</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  header: {
    alignItems: "center",
    marginBottom: 28,
  },

  avatarWrap: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.cardAlt,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  avatar: {
    width: "100%",
    height: "100%",
  },

  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 14,
  },

  email: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
    marginBottom: 16,
  },

  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },

  primaryText: {
    color: "#0b1220",
    fontWeight: "bold",
  },

  removeText: {
    color: colors.negative,
    marginTop: 14,
    fontSize: 13,
  },

  section: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
  },

  previewBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#000",
  },

  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fff",
  },

  ghostText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
