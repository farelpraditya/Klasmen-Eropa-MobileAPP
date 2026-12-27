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


export interface ApiMatchesResponse {
  matches: ApiMatch[];
}

export interface ApiMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
}
