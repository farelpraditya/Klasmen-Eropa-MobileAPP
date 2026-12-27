import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const MATCH_ALERTS_CHANNEL = "match-alerts-v3";

export type MissionNotificationData = {
  screen?: string;
  teamId?: string;
  [key: string]: unknown;
};

export async function setupDeviceAndChannel(): Promise<boolean> {
  try {
    console.log("================================");
    console.log("NOTIFICATION DEVICE DIAGNOSTIC");
    console.log("================================");

    console.log("Platform:", Platform.OS);
    console.log("Is physical device:", Device.isDevice);
    console.log("Device type:", Device.deviceType);

    if (!Device.isDevice) {
      console.warn(
        "[Notification] Perangkat tidak terdeteksi sebagai perangkat fisik.",
      );

      return false;
    }

    if (Platform.OS === "android") {
      console.log("[Notification] Membuat Android Notification Channel...");

      await Notifications.setNotificationChannelAsync(MATCH_ALERTS_CHANNEL, {
        name: "Peringatan Pertandingan",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#38bdf8",
      });

      console.log("[Notification] Notification Channel berhasil dibuat.");
    }

    const permission = await Notifications.getPermissionsAsync();

    console.log("[Notification] Permission status:", permission.status);
    console.log("[Notification] Can ask again:", permission.canAskAgain);
    console.log("[Notification] Device setup selesai.");

    return true;
  } catch (error) {
    console.error(
      "[Notification] Gagal melakukan device setup atau membuat channel:",
      error,
    );

    return false;
  }
}

export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  try {
    console.log("================================");
    console.log("PUSH TOKEN REGISTRATION");
    console.log("================================");

    const ready = await setupDeviceAndChannel();

    if (!ready) {
      console.warn(
        "[Push Token] Device setup gagal. Proses registrasi dihentikan.",
      );

      return null;
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    console.log("[Push Token] Existing permission:", existingStatus);

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      console.log("[Push Token] Meminta izin notifikasi kepada pengguna...");

      const { status } = await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    console.log("[Push Token] Final permission:", finalStatus);

    if (finalStatus !== "granted") {
      console.warn("[Push Token] Izin notifikasi belum diberikan.");

      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (
        Constants as unknown as {
          easConfig?: { projectId?: string };
        }
      ).easConfig?.projectId;

    console.log("[Push Token] EAS Project ID:", projectId);

    if (!projectId) {
      throw new Error(
        "EAS Project ID tidak ditemukan. Periksa extra.eas.projectId pada app.json.",
      );
    }

    console.log("[Push Token] Mengambil Expo Push Token...");

    const pushTokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    const token = pushTokenData.data;

    console.log("[Push Token] Berhasil mendapatkan token:", token);

    return token;
  } catch (error) {
    console.error("[Push Token] Gagal mengambil push token:", error);

    return null;
  }
}

export async function scheduleInstantMatchAlert(
  teamName: string,
  teamId: string,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `⚽ ${teamName}`,
      body: `Update terbaru untuk ${teamName} sudah tersedia. Ketuk untuk melihat detail.`,
      data: {
        screen: "/team/[id]",
        teamId,
      },
    },
    trigger: null,
  });
}

export async function scheduleMatchReminder(
  teamName: string,
  teamId: string,
  secondsFromNow: number,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat Pertandingan",
      body: `${teamName} akan segera bertanding! Jangan sampai ketinggalan.`,
      data: {
        screen: "/team/[id]",
        teamId,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.floor(secondsFromNow)),
      repeats: false,
      channelId: MATCH_ALERTS_CHANNEL,
    },
  });
}

export async function scheduleDailyStandingsDigest(
  hour: number,
  minute: number,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "📰 Ringkasan Klasemen Hari Ini",
      body: "Cek perubahan posisi Liga Champions & Liga Europa pagi ini.",
      data: {
        screen: "/",
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: MATCH_ALERTS_CHANNEL,
    },
  });
}

export async function cancelReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.dismissAllNotificationsAsync();
}

export function resolveNotificationRoute(
  data: MissionNotificationData | undefined | null,
): string {
  if (!data) {
    return "/";
  }

  if (data.screen === "/team/[id]" && data.teamId) {
    return `/team/${data.teamId}`;
  }

  if (typeof data.screen === "string" && data.screen.length > 0) {
    return data.screen;
  }

  return "/";
}
