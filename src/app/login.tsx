
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callsign, setCallsign] = useState("");
  const [role, setRole] = useState("PLAYER");

  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleAuth = async () => {
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanCallsign = callsign.trim();
    const cleanRole = role.trim().toUpperCase() || "PLAYER";

    // Validasi email
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setFeedback("Format email tidak valid.");
      return;
    }

    // Validasi password
    if (password.length < 6) {
      setFeedback("Password minimal 6 karakter.");
      return;
    }

    // Validasi callsign
    if (isRegistering && !cleanCallsign) {
      setFeedback("CallSign / Nama panggilan wajib diisi.");
      return;
    }

    setLoading(true);
    setFeedback("");

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              display_name: cleanCallsign,
              callsign: cleanCallsign,
              role: cleanRole,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          Alert.alert(
            "Pendaftaran Berhasil",
            "Akun berhasil dibuat dan kamu sudah masuk.",
          );
        } else {
          Alert.alert(
            "Pendaftaran Berhasil",
            "Silakan periksa email untuk melakukan verifikasi akun.",
          );

          setIsRegistering(false);
          setPassword("");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (err: unknown) {
      console.error("Authentication error:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat melakukan autentikasi.";

      setFeedback(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchMode = () => {
    if (loading) return;

    setIsRegistering((previous) => !previous);
    setFeedback("");
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.card}>
        <Text style={s.title}>Klasemen Eropa</Text>

        <Text style={s.subtitle}>
          {isRegistering ? "Buat akun baru" : "Masuk ke akunmu"}
        </Text>

        {isRegistering && (
          <>
            <Text style={s.label}>CALLSIGN / NAMA PANGGILAN</Text>

            <TextInput
              style={s.input}
              value={callsign}
              onChangeText={(value) => {
                setCallsign(value);
                setFeedback("");
              }}
              placeholder="mis. BolaFan"
              placeholderTextColor="#8b94ad"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />

            <Text style={s.label}>ROLE</Text>

            <TextInput
              style={s.input}
              value={role}
              onChangeText={(value) => {
                setRole(value);
                setFeedback("");
              }}
              placeholder="PLAYER"
              placeholderTextColor="#8b94ad"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="next"
            />
          </>
        )}

        <Text style={s.label}>EMAIL</Text>

        <TextInput
          style={s.input}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setFeedback("");
          }}
          placeholder="nama@email.com"
          placeholderTextColor="#8b94ad"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
        />

        <Text style={s.label}>PASSWORD</Text>

        <TextInput
          style={s.input}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setFeedback("");
          }}
          placeholder="Minimal 6 karakter"
          placeholderTextColor="#8b94ad"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isRegistering ? "new-password" : "current-password"}
          returnKeyType="go"
          onSubmitEditing={handleAuth}
        />

        <Pressable
          style={[s.btn, loading && { opacity: 0.6 }]}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={s.btnText}>
              {isRegistering ? "Daftar" : "Masuk"}
            </Text>
          )}
        </Pressable>

        <Pressable
          disabled={loading}
          onPress={handleSwitchMode}
        >
          <Text style={s.switch}>
            {isRegistering
              ? "Sudah punya akun? Masuk"
              : "Belum punya akun? Daftar di sini"}
          </Text>
        </Pressable>

        {!!feedback && (
          <Text style={s.feedback}>{feedback}</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b0f1a",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#151b2b",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#2a3350",
  },
  title: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: "#8b94ad",
    textAlign: "center",
    marginBottom: 12,
    marginTop: 4,
  },
  label: {
    color: "#8b94ad",
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#1d2538",
    color: "#ffffff",
    borderRadius: 10,
    padding: 12,
  },
  btn: {
    backgroundColor: "#3b82f6",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 18,
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "800",
  },
  switch: {
    color: "#8b94ad",
    textAlign: "center",
    marginTop: 14,
    fontSize: 12,
  },
  feedback: {
    color: "#ef4444",
    textAlign: "center",
    marginTop: 12,
    fontSize: 12,
  },
});
