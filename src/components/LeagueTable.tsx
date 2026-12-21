import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, View } from "react-native";
import { pageStyles } from "../constants/pageStyles";
import { colors, styles } from "../constants/styles";
import { League } from "../types";
import { getSortedTeams } from "../utils/standings";
import StandingRow from "./StandingRow";

interface LeagueTableProps {
  league: League;
  search: string;
}

const legendItems = [
  { id: "direct", label: "16 Besar", color: colors.direct },
  { id: "playoff", label: "Playoff", color: colors.playoff },
  { id: "out", label: "Tersingkir", color: colors.out },
];

export default function LeagueTable({ league, search }: LeagueTableProps) {
  const rows = useMemo(() => {
    return getSortedTeams(league.id)
      .map((team, index) => ({ team, position: index + 1 }))
      .filter((row) =>
        row.team.name.toLowerCase().includes(search.toLowerCase()),
      );
  }, [league.id, search]);

  return (
    <View style={styles.card}>
      <View style={[styles.cardAccent, { backgroundColor: league.color }]} />

      <View style={styles.leagueHeader}>
        <View style={[styles.leagueIcon, { backgroundColor: league.color }]}>
          <Ionicons name="trophy" size={24} color="white" />
        </View>
        <View style={styles.leagueInfo}>
          <Text style={styles.leagueName}>{league.name}</Text>
          <Text style={styles.leagueSubtitle}>{league.subtitle}</Text>
        </View>
        <View style={styles.leagueBadge}>
          <Text style={styles.leagueBadgeText}>{rows.length} Tim</Text>
        </View>
      </View>

      <View style={styles.tableHeader}>
        <Text style={styles.headTeam}>TIM</Text>
        <Text style={[styles.headCell, { width: 26 }]}>M</Text>
        <Text style={[styles.headCell, { width: 38 }]}>SG</Text>
        <Text style={[styles.headCell, { width: 42 }]}>PTS</Text>
      </View>

      {rows.map((row) => (
        <StandingRow
          key={row.team.id}
          team={row.team}
          position={row.position}
          league={league}
        />
      ))}

      {rows.length === 0 ? (
        <Text style={pageStyles.emptyText}>Tim tidak ditemukan</Text>
      ) : null}

      <View style={styles.legend}>
        {legendItems.map((item) => (
          <View key={item.id} style={styles.legendItem}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: item.color,
              }}
            />
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
