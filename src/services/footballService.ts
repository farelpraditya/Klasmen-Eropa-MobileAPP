import {
    ApiArea,
    ApiStandingRow,
    ApiStandingsResponse,
    ApiTeamsResponse,
    LeagueId,
    Team,
} from "../types";
import { ApiMatchesResponse } from "../types/api";

const BASE_URL = "https://api.football-data.org/v4";
const API_KEY = process.env.EXPO_PUBLIC_FOOTBALL_API_KEY;

const COMPETITION_CODES: Record<LeagueId, string> = {
  ucl: "CL",
  uel: "EL",
};

const AREA_MAP: Record<string, { country: string; flag: string }> = {
  ENG: { country: "Inggris", flag: "gb-eng" },
  SCO: { country: "Skotlandia", flag: "gb-sct" },
  WAL: { country: "Wales", flag: "gb-wls" },
  NIR: { country: "Irlandia Utara", flag: "gb-nir" },
  IRL: { country: "Irlandia", flag: "ie" },
  ESP: { country: "Spanyol", flag: "es" },
  ITA: { country: "Italia", flag: "it" },
  DEU: { country: "Jerman", flag: "de" },
  GER: { country: "Jerman", flag: "de" },
  FRA: { country: "Prancis", flag: "fr" },
  PRT: { country: "Portugal", flag: "pt" },
  POR: { country: "Portugal", flag: "pt" },
  NLD: { country: "Belanda", flag: "nl" },
  NED: { country: "Belanda", flag: "nl" },
  BEL: { country: "Belgia", flag: "be" },
  TUR: { country: "Turki", flag: "tr" },
  CHE: { country: "Swiss", flag: "ch" },
  SUI: { country: "Swiss", flag: "ch" },
  AUT: { country: "Austria", flag: "at" },
  GRC: { country: "Yunani", flag: "gr" },
  GRE: { country: "Yunani", flag: "gr" },
  CZE: { country: "Ceko", flag: "cz" },
  DNK: { country: "Denmark", flag: "dk" },
  DEN: { country: "Denmark", flag: "dk" },
  NOR: { country: "Norwegia", flag: "no" },
  SWE: { country: "Swedia", flag: "se" },
  FIN: { country: "Finlandia", flag: "fi" },
  UKR: { country: "Ukraina", flag: "ua" },
  SRB: { country: "Serbia", flag: "rs" },
  HRV: { country: "Kroasia", flag: "hr" },
  CRO: { country: "Kroasia", flag: "hr" },
  POL: { country: "Polandia", flag: "pl" },
  ISR: { country: "Israel", flag: "il" },
  CYP: { country: "Siprus", flag: "cy" },
  HUN: { country: "Hungaria", flag: "hu" },
  SVK: { country: "Slovakia", flag: "sk" },
  SVN: { country: "Slovenia", flag: "si" },
  AZE: { country: "Azerbaijan", flag: "az" },
  KAZ: { country: "Kazakhstan", flag: "kz" },
  BGR: { country: "Bulgaria", flag: "bg" },
  BUL: { country: "Bulgaria", flag: "bg" },
  ROU: { country: "Rumania", flag: "ro" },
  ROM: { country: "Rumania", flag: "ro" },
  RUS: { country: "Rusia", flag: "ru" },
};

function request<T>(path: string): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!API_KEY) {
      reject(
        "API key belum diisi. Cek file .env lalu jalankan: npx expo start -c",
      );
      return;
    }

    fetch(`${BASE_URL}${path}`, { headers: { "X-Auth-Token": API_KEY } })
      .then((response) => {
        if (response.ok) {
          resolve(response.json() as Promise<T>);
        } else if (response.status === 403) {
          reject("Kompetisi ini tidak tersedia di paket API kamu (403).");
        } else if (response.status === 429) {
          reject(
            "Terlalu banyak request, tunggu 1 menit lalu coba lagi (429).",
          );
        } else {
          reject(`Gagal mengambil data (status ${response.status}).`);
        }
      })
      .catch(() => reject("Tidak ada koneksi internet."));
  });
}

function toTeam(
  row: ApiStandingRow,
  leagueId: LeagueId,
  areas: Map<number, ApiArea>,
): Team {
  const area = areas.get(row.team.id);
  const mapped = area ? AREA_MAP[area.code] : undefined;

  return {
    id: `${leagueId}-${row.team.id}`,
    leagueId,
    name: row.team.name,
    crest: row.team.crest,
    country: mapped ? mapped.country : area ? area.name : "-",
    countryCode: mapped
      ? mapped.flag
      : area
        ? area.code.slice(0, 2).toLowerCase()
        : "",
    played: row.playedGames,
    won: row.won,
    drawn: row.draw,
    lost: row.lost,
    goalsFor: row.goalsFor,
    goalsAgainst: row.goalsAgainst,
    form: row.form ? row.form.replace(/,/g, "") : undefined,
  };
}

export async function fetchTeams(leagueId: LeagueId): Promise<Team[]> {
  const code = COMPETITION_CODES[leagueId];

  const [standings, teamList] = await Promise.all([
    request<ApiStandingsResponse>(`/competitions/${code}/standings`),
    request<ApiTeamsResponse>(`/competitions/${code}/teams`),
  ]);

  const areas = new Map<number, ApiArea>(
    teamList.teams.map((t): [number, ApiArea] => [t.id, t.area]),
  );
  const total =
    standings.standings.find((s) => s.type === "TOTAL") ??
    standings.standings[0];

  return total ? total.table.map((row) => toTeam(row, leagueId, areas)) : [];
}


/**
 * Mengambil daftar pertandingan UCL untuk mendeteksi penyelesaian Matchday.
 * Endpoint menggunakan kompetisi CL yang sama dengan klasemen UCL.
 */
export async function fetchUclMatches(): Promise<ApiMatchesResponse["matches"]> {
  const response = await request<ApiMatchesResponse>("/competitions/CL/matches");
  return response.matches ?? [];
}
