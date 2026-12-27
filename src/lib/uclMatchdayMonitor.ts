import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, AppStateStatus } from "react-native";
import { fetchUclMatches } from "../services/footballService";
import { ApiMatch } from "../types/api";
import { sendUclMatchdayCompletedNotification } from "./notificationService";

const STORAGE_KEY = "@klasemen-eropa/ucl-matchday-status/v1";
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const CHECK_HOURS_WIB = [0, 6, 12, 18];

type StoredMatchdayStatus = Record<string, boolean>;

function getMatchdayKey(match: ApiMatch): string | null {
  if (typeof match.matchday !== "number") return null;
  const seasonId = match.season?.id ?? match.season?.startDate ?? "current";
  return `${seasonId}-${match.matchday}`;
}

function isMatchdayFinished(matches: ApiMatch[]): boolean {
  return matches.length > 0 && matches.every((match) => match.status === "FINISHED");
}

/**
 * Memeriksa transisi satu Matchday dari belum selesai menjadi selesai.
 * Pemeriksaan pertama hanya membuat baseline agar putaran lama tidak memicu
 * notifikasi secara retroaktif.
 */
export async function checkUclMatchdayCompletion(): Promise<{
  checkedMatchdays: number;
  notificationsSent: number;
}> {
  const matches = await fetchUclMatches();
  if (matches.length === 0) {
    throw new Error("API tidak mengembalikan data pertandingan UCL.");
  }

  const grouped = new Map<string, ApiMatch[]>();
  for (const match of matches) {
    const key = getMatchdayKey(match);
    if (!key) continue;
    const existing = grouped.get(key) ?? [];
    existing.push(match);
    grouped.set(key, existing);
  }

  if (grouped.size === 0) {
    throw new Error("Tidak ditemukan data Matchday pada respons API UCL.");
  }

  let stored: StoredMatchdayStatus = {};
  const rawStored = await AsyncStorage.getItem(STORAGE_KEY);
  if (rawStored) {
    try {
      stored = JSON.parse(rawStored) as StoredMatchdayStatus;
    } catch {
      stored = {};
    }
  }

  let notificationsSent = 0;

  for (const [key, fixtures] of grouped.entries()) {
    const finished = isMatchdayFinished(fixtures);
    const previousStatus = stored[key];

    // Baseline: jangan kirim notifikasi untuk putaran yang sudah selesai
    // sebelum fitur pertama kali dijalankan.
    if (typeof previousStatus === "undefined") {
      stored[key] = finished;
      continue;
    }

    // Hanya transisi false -> true yang memicu notifikasi.
    if (previousStatus === false && finished) {
      const matchday = fixtures[0].matchday;
      if (typeof matchday === "number") {
        await sendUclMatchdayCompletedNotification(matchday);
        notificationsSent += 1;
        stored[key] = true;
      }
    } else if (finished) {
      // Status selesai bersifat final agar tidak mengirim ulang.
      stored[key] = true;
    }
  }

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

  return {
    checkedMatchdays: grouped.size,
    notificationsSent,
  };
}

/** Menghitung jeda menuju jadwal tetap 00.00, 06.00, 12.00, atau 18.00 WIB. */
function getDelayUntilNextWibCheck(now: Date = new Date()): number {
  const wibNow = new Date(now.getTime() + WIB_OFFSET_MS);
  const currentHour = wibNow.getUTCHours();

  let nextHour = CHECK_HOURS_WIB.find((hour) => hour > currentHour);
  let addDay = false;

  if (typeof nextHour === "undefined") {
    nextHour = CHECK_HOURS_WIB[0];
    addDay = true;
  }

  const nextWib = new Date(
    Date.UTC(
      wibNow.getUTCFullYear(),
      wibNow.getUTCMonth(),
      wibNow.getUTCDate() + (addDay ? 1 : 0),
      nextHour,
      0,
      0,
      0,
    ),
  );

  return Math.max(1000, nextWib.getTime() - wibNow.getTime());
}

/**
 * Menjalankan pemeriksaan saat aplikasi aktif, lalu pada jadwal tetap WIB.
 * Timer dihentikan saat aplikasi masuk background dan dijadwalkan ulang
 * ketika aplikasi kembali aktif.
 */
export function startUclMatchdayMonitor(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let checking = false;

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const scheduleNextCheck = () => {
    if (stopped || AppState.currentState !== "active") return;
    clearTimer();
    timer = setTimeout(async () => {
      await runCheck();
      scheduleNextCheck();
    }, getDelayUntilNextWibCheck());
  };

  const runCheck = async () => {
    if (stopped || checking || AppState.currentState !== "active") return;
    checking = true;
    try {
      const result = await checkUclMatchdayCompletion();
      console.log(
        `[UCL Matchday Monitor] ${result.checkedMatchdays} Matchday diperiksa; ${result.notificationsSent} notifikasi dikirim.`,
      );
    } catch (error) {
      console.warn("[UCL Matchday Monitor] Pemeriksaan gagal:", error);
    } finally {
      checking = false;
    }
  };

  const handleAppStateChange = (state: AppStateStatus) => {
    if (state === "active") {
      clearTimer();
      void runCheck().finally(scheduleNextCheck);
    } else {
      clearTimer();
    }
  };

  const subscription = AppState.addEventListener("change", handleAppStateChange);

  if (AppState.currentState === "active") {
    void runCheck().finally(scheduleNextCheck);
  }

  return () => {
    stopped = true;
    clearTimer();
    subscription.remove();
  };
}
