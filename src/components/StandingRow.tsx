import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { colors, styles } from "../constants/styles";
import { League, Team } from "../types";
import {
  formatGoalDiff,
  getFormColor,
  getGoalDiff,
  getPoints,
  getZoneColor,
} from "../utils/standings";
import TeamCrest from "./TeamCrest";

interface StandingRowProps {
  team: Team;
  position: number;
  league: League;
}

export default function StandingRow({
  team,
  position,
  league,
}: StandingRowProps) {
  const goalDiff = getGoalDiff(team);
  const zoneColor = getZoneColor(position, league);
  const formList = team.form ? team.form.split("") : [];

  const openDetail = () => {
    router.push({ pathname: "/team/[id]", params: { id: team.id } });
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
      onPress={openDetail}
    >
      <View style={[styles.zoneStripe, { backgroundColor: zoneColor }]} />

      <View style={styles.rowContent}>
        <View style={[styles.posBadge, { backgroundColor: `${zoneColor}33` }]}>
          <Text style={[styles.posText, { color: zoneColor }]}>{position}</Text>
        </View>

        <TeamCrest
          crest={team.crest}
          countryCode={team.countryCode}
          style={styles.flag}
        />

        <View style={styles.teamBox}>
          <Text style={styles.teamName}>{team.name}</Text>
          <View style={styles.teamMeta}>
            <Text style={styles.teamCountry}>{team.country}</Text>
            <View style={styles.formRow}>
              {formList.map((result, index) => (
                <View
                  key={index}
                  style={[
                    styles.formDot,
                    { backgroundColor: getFormColor(result) },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        <Text style={styles.cell}>{team.played}</Text>

        <Text
          style={[
            styles.gdCell,
            { color: goalDiff >= 0 ? colors.positive : colors.negative },
          ]}
        >
          {formatGoalDiff(goalDiff)}
        </Text>

        <View style={styles.pointsPill}>
          <Text style={styles.pointsText}>{getPoints(team)}</Text>
        </View>
      </View>
    </Pressable>
  );
}
