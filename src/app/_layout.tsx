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

  // Listener notifikasi dengan nilai awal null.
  const notificationListener = useRef<Notifications.EventSubscription | null>(
    null,
  );

  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  // Pengaturan navigasi berdasarkan status autentikasi.
  useEffect(() => {
    if (isLoading) return;

    const onLogin = (segments[0] as string | undefined) === "login";

    if (!user && !onLogin) {
      router.replace("/login" as Href);
    } else if (user && onLogin) {
      router.replace("/" as Href);
    }
  }, [user, isLoading, segments, router]);

  // Siklus hidup notifikasi dan navigasi dari notifikasi.
  useEffect(() => {
    let isMounted = true;

    // Cold-Start: aplikasi dibuka melalui notifikasi ketika sebelumnya mati.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!isMounted || !response) return;

      const data = response.notification.request.content
        .data as MissionNotificationData;

      console.log("App launched from killed state by notification:", data);

      router.push(resolveNotificationRoute(data) as Href);
    });

    // Notifikasi diterima ketika aplikasi sedang aktif.
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log(
          "Foreground notification received:",
          notification.request.content,
        );
      });

    // Pengguna mengetuk notifikasi dari latar belakang.
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content
          .data as MissionNotificationData;

        console.log("Notification tapped with payload:", data);

        router.push(resolveNotificationRoute(data) as Href);
      });

    // Membersihkan listener ketika komponen dilepas.
    return () => {
      isMounted = false;

      notificationListener.current?.remove();
      responseListener.current?.remove();

      notificationListener.current = null;
      responseListener.current = null;
    };
  }, [router]);

  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#0b0f1a",
          },
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false }} />

        <Stack.Screen name="profile" options={{ headerShown: false }} />

        <Stack.Screen name="notifikasi" options={{ headerShown: false }} />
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
