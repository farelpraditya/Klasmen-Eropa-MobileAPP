import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../constants/styles";

type Props = {
  onCaptured: (uri: string) => void;
  onCancel: () => void;
};

export default function LocationCapture({ onCaptured, onCancel }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [taking, setTaking] = useState<boolean>(false);

  const cameraRef = useRef<CameraView>(null);

  function toggleFacing() {
    setFacing((current) => (current === "front" ? "back" : "front"));
  }

  async function takePicture() {
    if (taking || !cameraRef.current) return;

    setTaking(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      if (photo?.uri) {
        onCaptured(photo.uri);
      }
    } catch (err) {
      console.warn("Gagal mengambil foto:", err);
    } finally {
      setTaking(false);
    }
  }

  if (!permission) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={colors.accent} />
        <Text style={s.message}>Memeriksa permission kamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={s.center}>
        <Text style={s.message}>Aplikasi membutuhkan akses kamera</Text>

        <Pressable style={s.primaryBtn} onPress={requestPermission}>
          <Text style={s.btnText}>Izinkan Kamera</Text>
        </Pressable>

        <Pressable onPress={onCancel}>
          <Text style={s.link}>Batal</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />

      <View style={s.controls}>
        <Pressable style={s.sideBtn} onPress={onCancel}>
          <Ionicons name="close" size={26} color="#fff" />
        </Pressable>

        <Pressable
          style={[s.shutter, taking && { opacity: 0.5 }]}
          onPress={takePicture}
          disabled={taking}
        >
          <View style={s.shutterInner} />
        </Pressable>

        <Pressable style={s.sideBtn} onPress={toggleFacing}>
          <Ionicons name="camera-reverse" size={26} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  message: {
    color: colors.text,
    marginVertical: 12,
    textAlign: "center",
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  btnText: {
    color: "#0b1220",
    fontWeight: "bold",
  },
  link: {
    color: colors.muted,
    marginTop: 16,
  },
  controls: {
    position: "absolute",
    bottom: 36,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  sideBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#fff",
  },
});
