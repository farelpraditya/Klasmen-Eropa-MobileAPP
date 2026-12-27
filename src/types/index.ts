export type LeagueId = "ucl" | "uel";

export interface League {
  readonly id: LeagueId;
  name: string;
  subtitle: string;
  color: string;
  directCount: number;
  playoffCount: number;
}

export interface Team {
  readonly id: string;
  leagueId: LeagueId;
  name: string;
  crest?: string;
  country: string;
  countryCode: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  form?: string;
}

export type FilterId = LeagueId | "all";

export interface ApiArea {
  name: string;
  code: string;
}

export interface ApiTeamRef {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  crest: string;
}

export interface ApiStandingRow {
  position: number;
  team: ApiTeamRef;
  playedGames: number;
  form: string | null;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}

export interface ApiStandingsResponse {
  standings: { stage: string; type: string; table: ApiStandingRow[] }[];
}

export interface ApiTeamsResponse {
  teams: { id: number; name: string; area: ApiArea }[];
}
