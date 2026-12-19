import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

/**
 * 1.0 NOTIFICATION HANDLER CONFIG
 * Must run at module scope (outside any component) so the OS knows how to
 * behave while a notification arrives and the app is in the foreground.
 * Without this, Android/iOS mutes the banner & sound while the app is open.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const MATCH_ALERTS_CHANNEL = "match-alerts";

export type MissionNotificationData = {
  screen?: string;
  teamId?: string;
  [key: string]: unknown;
};

/**
 * STEP 1: Physical hardware check.
 * Emulators don't have a real push hardware antenna/crypto chip, so a token
 * request there is pointless - Expo's push server would just ignore it.
 *
 * STEP 2: Android Notification Channel (required on Android 8.0 / API 26+).
 * Without an explicit channel, Android silently blocks the notification.
 */
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (!Device.isDevice) {
    console.warn(
      "Harus menggunakan perangkat fisik untuk Notifikasi Push Jarak Jauh! Emulator tidak dapat menghasilkan token yang valid.",
    );
    return false;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(MATCH_ALERTS_CHANNEL, {
      name: "Peringatan Pertandingan",
      importance: Notifications.AndroidImportance.MAX, // Heads-up banner + sound + vibration
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#38bdf8",
      sound: "default",
    });
  }

  return true;
}

/**
 * STEP 3 & 4: Ask the user for permission, then fetch the device's unique
 * ExponentPushToken so a backend (or the Expo web test tool) can target it.
 */
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  const ready = await setupDeviceAndChannel();
  if (!ready) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("Izin notifikasi ditolak oleh pengguna.");
    return null;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );

    return pushTokenData.data;
  } catch (error) {
    console.error("Gagal mengambil push token:", error);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* LOCAL & SCHEDULED NOTIFICATIONS (Modul 6, Bagian 2)                 */
/* ------------------------------------------------------------------ */

/** Fires immediately (trigger: null) - e.g. "Tim favoritmu baru saja mencetak gol!" */
export async function scheduleInstantMatchAlert(
  teamName: string,
  teamId: string,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `⚽ ${teamName}`,
      body: `Update terbaru untuk ${teamName} sudah tersedia. Ketuk untuk melihat detail.`,
      sound: true,
      data: { screen: "/team/[id]", teamId },
    },
    trigger: null,
  });
}

/** Fires once after `secondsFromNow` - e.g. pengingat kickoff pertandingan. */
export async function scheduleMatchReminder(
  teamName: string,
  teamId: string,
  secondsFromNow: number,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Pengingat Pertandingan`,
      body: `${teamName} akan segera bertanding! Jangan sampai ketinggalan.`,
      sound: true,
      data: { screen: "/team/[id]", teamId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondsFromNow,
      repeats: false,
    },
  });
}

/** Repeats daily at a fixed clock time - e.g. ringkasan klasemen tiap pagi. */
export async function scheduleDailyStandingsDigest(
  hour: number,
  minute: number,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "📰 Ringkasan Klasemen Hari Ini",
      body: "Cek perubahan posisi Liga Champions & Liga Europa pagi ini.",
      sound: true,
      data: { screen: "/" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

/** Cancels one specific scheduled notification by its returned ID. */
export async function cancelReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/** Wipes every scheduled notification and dismisses active tray alerts. */
export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

/* ------------------------------------------------------------------ */
/* IN-APP ROUTING (Modul 6, Bagian 4 - Dispatcher Taktis)              */
/* ------------------------------------------------------------------ */

/**
 * Reads a notification's data payload and resolves it to an in-app route.
 * Falls back to the home screen ("/") when no destination is specified.
 * Used by the listeners registered in app/_layout.tsx for all three
 * lifecycle states: foreground, background (tray tap) and cold-start.
 */
export function resolveNotificationRoute(
  data: MissionNotificationData | undefined | null,
): string {
  if (!data) return "/";

  if (data.screen === "/team/[id]" && data.teamId) {
    return `/team/${data.teamId}`;
  }

  if (typeof data.screen === "string" && data.screen.length > 0) {
    return data.screen;
  }

  return "/";
}
