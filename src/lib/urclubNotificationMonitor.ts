import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { AppState, AppStateStatus } from "react-native";
import { Team } from "../types";
import { fetchTeams, fetchUclMatches } from "../services/footballService";

const FAVORITES_KEY = "@urclub/favorite-team-ids";
const POSITIONS_KEY = "@urclub/last-ucl-positions";
const MATCHDAY_KEY = "@urclub/notified-matchdays";
const LAST_CHECK_KEY = "@urclub/last-monitor-check";
export const MONITOR_INTERVAL_MS = 6 * 60 * 60 * 1000;

type PositionMap = Record<string, { name: string; position: number }>;

export async function getFavoriteTeamIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) as string[] : [];
  } catch {
    return [];
  }
}

export async function saveFavoriteTeamIds(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify([...new Set(ids)]));
}

async function notify(title: string, body: string, data: Record<string, unknown>) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { screen: "/", ...data } },
    trigger: null,
  });
}

/**
 * Dipanggil setelah klasemen UCL berhasil dimuat.
 * Posisi ditentukan dari urutan array API (baris pertama = posisi 1).
 * Pemeriksaan pertama hanya menyimpan baseline, tidak mengirim notifikasi.
 */
export async function checkFavoriteRankingChanges(teams: Team[]): Promise<void> {
  const favorites = await getFavoriteTeamIds();
  if (!favorites.length || !teams.length) return;

  const current: PositionMap = {};
  teams.forEach((team, index) => {
    current[team.id] = { name: team.name, position: index + 1 };
  });

  const rawPrevious = await AsyncStorage.getItem(POSITIONS_KEY);
  const previous = rawPrevious ? JSON.parse(rawPrevious) as PositionMap : null;

  if (previous) {
    for (const teamId of favorites) {
      const before = previous[teamId];
      const after = current[teamId];
      if (!before || !after || before.position === after.position) continue;

      const direction = after.position < before.position ? "naik" : "turun";
      await notify(
        `Peringkat ${after.name} berubah`,
        `${after.name} ${direction} dari posisi ${before.position} ke posisi ${after.position} di klasemen UCL.`,
        { type: "favorite-ranking", teamId },
      );
    }
  }

  await AsyncStorage.setItem(POSITIONS_KEY, JSON.stringify(current));
}

/**
 * Notifikasi hanya dibuat saat ada Matchday dengan pertandingan dan semuanya FINISHED.
 * ID matchday disimpan agar tidak mengirim notifikasi berulang.
 */
export async function checkCompletedUclMatchdays(): Promise<void> {
  const matches = await fetchUclMatches();
  const grouped = new Map<number, typeof matches>();

  for (const match of matches) {
    if (typeof match.matchday !== "number") continue;
    const group = grouped.get(match.matchday) ?? [];
    group.push(match);
    grouped.set(match.matchday, group);
  }

  const rawNotified = await AsyncStorage.getItem(MATCHDAY_KEY);
  const notified = new Set<number>(rawNotified ? JSON.parse(rawNotified) as number[] : []);

  for (const [matchday, games] of grouped.entries()) {
    if (!games.length || !games.every((game) => game.status === "FINISHED")) continue;
    if (notified.has(matchday)) continue;

    await notify(
      `Matchday ${matchday} UCL selesai!`,
      `Seluruh pertandingan Matchday ${matchday} telah selesai. Klasemen terbaru sudah tersedia.`,
      { type: "ucl-matchday-complete", matchday },
    );
    notified.add(matchday);
  }

  await AsyncStorage.setItem(MATCHDAY_KEY, JSON.stringify([...notified]));
}

let interval: ReturnType<typeof setInterval> | null = null;
let appStateSubscription: { remove: () => void } | null = null;
let checking = false;

async function runMonitorCheck() {
  if (checking || AppState.currentState !== "active") return;
  checking = true;
  try {
    const uclTeams = await fetchTeams("ucl");
    if (uclTeams.length) await checkFavoriteRankingChanges(uclTeams);
    await checkCompletedUclMatchdays();
    await AsyncStorage.setItem(LAST_CHECK_KEY, new Date().toISOString());
  } catch (error) {
    console.warn("[URCLUB notifications] Monitor check failed:", error);
  } finally {
    checking = false;
  }
}

/**
 * Pemantauan hanya berjalan saat aplikasi aktif. Saat aplikasi dibuka,
 * pengecekan dilakukan jika sudah lewat interval 6 jam dari pemeriksaan terakhir.
 */
export async function startUclNotificationMonitor(): Promise<() => void> {
  const lastCheck = await AsyncStorage.getItem(LAST_CHECK_KEY);
  const elapsed = lastCheck ? Date.now() - new Date(lastCheck).getTime() : Infinity;

  if (elapsed >= MONITOR_INTERVAL_MS) {
    await runMonitorCheck();
  }

  if (interval) clearInterval(interval);
  interval = setInterval(runMonitorCheck, MONITOR_INTERVAL_MS);

  appStateSubscription?.remove();
  appStateSubscription = AppState.addEventListener("change", (state: AppStateStatus) => {
    if (state === "active") {
      void runMonitorCheck();
    }
  });

  return stopUclNotificationMonitor;
}

export function stopUclNotificationMonitor(): void {
  if (interval) clearInterval(interval);
  interval = null;
  appStateSubscription?.remove();
  appStateSubscription = null;
}
