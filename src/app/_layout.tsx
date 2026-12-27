import * as Notifications from "expo-notifications";
import { Href, Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import MiniPlayer from "../components/MiniPlayer";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { MusicProvider } from "../context/MusicContext";
import { ProfileProvider } from "../context/ProfileContext";
import {
  MissionNotificationData,
  resolveNotificationRoute,
} from "../lib/notificationService";

function NavigationGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const notificationListener = useRef<Notifications.EventSubscription>();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    if (isLoading) return;

    const onLogin = (segments[0] as string | undefined) === "login";

    if (!user && !onLogin) {
      router.replace("/login" as Href);
    } else if (user && onLogin) {
      router.replace("/" as Href);
    }
  }, [user, isLoading, segments]);

  // 4.1 & 4.2 — Siklus Hidup Notifikasi & Perutingan Dalam Aplikasi
  useEffect(() => {
    // Cold-Start: aplikasi dibuka ulang dari kondisi mati karena notifikasi diketuk.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const data = response.notification.request.content
        .data as MissionNotificationData;
      console.log("App launched from killed state by notification:", data);
      router.push(resolveNotificationRoute(data) as Href);
    });

    // Latar Depan: notifikasi tiba saat pengguna sedang aktif melihat aplikasi.
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log(
          "Foreground notification received:",
          notification.request.content,
        );
      },
    );

    // Latar Belakang: pengguna menarik baki notifikasi lalu mengetuk banner.
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content
          .data as MissionNotificationData;
        console.log("Notification tapped with payload:", data);
        router.push(resolveNotificationRoute(data) as Href);
      });

    // Pembersihan langganan agar tidak ada pendengar zombie / memory leak.
    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ title: "Profil" }} />
        <Stack.Screen name="notifikasi" options={{ title: "Notifikasi" }} />
      </Stack>

      <MiniPlayer />

      {isLoading && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#0b0f1a",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ActivityIndicator size="large" color="#ffffff" />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <MusicProvider>
          <NavigationGuard />
        </MusicProvider>
      </ProfileProvider>
    </AuthProvider>
  );
}
