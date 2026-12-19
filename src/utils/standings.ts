import { colors } from "../constants/styles";
import { leagues, teams } from "../data/standings";
import { League, LeagueId, Team } from "../types";

const DIRECT_QUALIFY_MAX = 8;
const PLAYOFF_MAX = 24;

export function getPoints(team: Team): number {
  return team.won * 3 + team.drawn;
}

export function getGoalDiff(team: Team): number {
  return team.goalsFor - team.goalsAgainst;
}

export function formatGoalDiff(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function getFlagUrl(countryCode: string): string {
  return `https://flagcdn.com/w160/${countryCode}.png`;
}

export function getFormColor(result: string): string {
  if (result === "W") return colors.direct;
  if (result === "D") return colors.playoff;
  return colors.out;
}

export function getZoneColor(position: number, _league?: League): string {
  if (position <= DIRECT_QUALIFY_MAX) return colors.direct;
  if (position <= PLAYOFF_MAX) return colors.playoff;
  return colors.out;
}

export function getLeagueById(id: LeagueId): League | undefined {
  return leagues.find((league) => league.id === id);
}

export function getTeamById(id?: string): Team | undefined {
  return teams.find((team) => team.id === id);
}

export function getSortedTeams(leagueId: LeagueId): Team[] {
  return teams
    .filter((team) => team.leagueId === leagueId)
    .sort((a, b) => {
      const pointDiff = getPoints(b) - getPoints(a);
      if (pointDiff !== 0) return pointDiff;

      const goalDiff = getGoalDiff(b) - getGoalDiff(a);
      if (goalDiff !== 0) return goalDiff;

      const scoredDiff = b.goalsFor - a.goalsFor;
      if (scoredDiff !== 0) return scoredDiff;

      return a.name.localeCompare(b.name);
    });
}

export function getTeamPosition(team: Team): number {
  const sorted = getSortedTeams(team.leagueId);
  return sorted.findIndex((item) => item.id === team.id) + 1;
}
