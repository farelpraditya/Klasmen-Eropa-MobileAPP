import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import TeamCrest from "../../components/TeamCrest";
import { pageStyles } from "../../constants/pageStyles";
import { colors } from "../../constants/styles";
import { scheduleMatchReminder } from "../../lib/notificationService";
import {
  formatGoalDiff,
  getFormColor,
  getGoalDiff,
  getLeagueById,
  getPoints,
  getSortedTeams,
  getTeamById,
  getTeamPosition,
} from "../../utils/standings";

export default function TeamDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [settingReminder, setSettingReminder] = useState<boolean>(false);

  const team = getTeamById(id);

  async function handleSetReminder() {
    if (!team || settingReminder) return;
    setSettingReminder(true);
    try {
      // Notifikasi lokal terjadwal: muncul 10 menit lagi, membawa payload
      // { screen: "/team/[id]", teamId } agar _layout.tsx bisa mengarahkan
      // kembali ke layar ini saat notifikasi diketuk.
      await scheduleMatchReminder(team.name, team.id, 600);
      Alert.alert(
        "Pengingat Disetel",
        `Kamu akan diingatkan tentang ${team.name} dalam 10 menit.`,
      );
    } catch (error) {
      Alert.alert("Gagal", String(error));
    } finally {
      setSettingReminder(false);
    }
  }

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  if (!team) {
    return (
      <View
        style={[
          pageStyles.detailContainer,
          { alignItems: "center", justifyContent: "center", padding: 24 },
        ]}
      >
        <Text style={pageStyles.detailName}>Tim tidak ditemukan</Text>
        <Pressable
          style={[
            pageStyles.button,
            {
              backgroundColor: colors.accent,
              marginTop: 20,
              paddingHorizontal: 24,
            },
          ]}
          onPress={goBack}
        >
          <Text style={[pageStyles.buttonText, { color: colors.background }]}>
            Kembali
          </Text>
        </Pressable>
      </View>
    );
  }

  const league = getLeagueById(team.leagueId);
  const position = getTeamPosition(team);
  const nextTeam = getSortedTeams(team.leagueId)[position];
  const goalDiff = getGoalDiff(team);
  const formList = team.form ? team.form.split("") : [];

  const stats = [
    { label: "Main", value: `${team.played}`, color: colors.text },
    { label: "Poin", value: `${getPoints(team)}`, color: colors.accent },
    { label: "Menang", value: `${team.won}`, color: colors.direct },
    { label: "Seri", value: `${team.drawn}`, color: colors.text },
    { label: "Kalah", value: `${team.lost}`, color: colors.out },
    { label: "Gol Masuk", value: `${team.goalsFor}`, color: colors.text },
    {
      label: "Gol Kemasukan",
      value: `${team.goalsAgainst}`,
      color: colors.text,
    },
    {
      label: "Selisih Gol",
      value: formatGoalDiff(goalDiff),
      color: goalDiff >= 0 ? colors.positive : colors.negative,
    },
  ];

  return (
    <ScrollView
      style={pageStyles.detailContainer}
      contentContainerStyle={pageStyles.detailContent}
    >
      <View style={pageStyles.detailCard}>
        <TeamCrest
          crest={team.crest}
          countryCode={team.countryCode}
          style={pageStyles.detailFlag}
        />
        <Text style={pageStyles.detailName}>{team.name}</Text>
        <Text style={pageStyles.detailCountry}>{team.country}</Text>

        <View style={pageStyles.detailChipRow}>
          <View style={pageStyles.detailChip}>
            <Ionicons
              name="trophy"
              size={14}
              color={league ? league.color : colors.accent}
            />
            <Text style={[pageStyles.detailChipText, { color: colors.text }]}>
              {league ? league.name : "-"}
            </Text>
          </View>
          <View style={pageStyles.detailChip}>
            <Ionicons name="podium" size={14} color={colors.accent} />
            <Text style={[pageStyles.detailChipText, { color: colors.text }]}>
              Peringkat {position}
            </Text>
          </View>
        </View>
      </View>

      <View style={pageStyles.statGrid}>
        {stats.map((item) => (
          <View key={item.label} style={pageStyles.statBox}>
            <Text style={[pageStyles.statValue, { color: item.color }]}>
              {item.value}
            </Text>
            <Text style={pageStyles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {formList.length > 0 ? (
        <View style={pageStyles.formCard}>
          <Text style={pageStyles.formTitle}>FORM 5 LAGA TERAKHIR</Text>
          <View style={pageStyles.formList}>
            {formList.map((result, index) => (
              <View
                key={index}
                style={[
                  pageStyles.formBadge,
                  { backgroundColor: getFormColor(result) },
                ]}
              >
                <Text style={pageStyles.formBadgeText}>{result}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Pressable
        style={[
          pageStyles.button,
          { backgroundColor: isFavorite ? colors.out : colors.cardAlt },
        ]}
        onPress={() => setIsFavorite(!isFavorite)}
      >
        <Ionicons
          name={isFavorite ? "heart" : "heart-outline"}
          size={20}
          color="white"
        />
        <Text style={[pageStyles.buttonText, { color: "white" }]}>
          {isFavorite ? "Favorit" : "Tambah ke Favorit"}
        </Text>
      </Pressable>

      <Pressable
        style={[pageStyles.button, { backgroundColor: colors.cardAlt }]}
        onPress={handleSetReminder}
        disabled={settingReminder}
      >
        <Ionicons name="alarm-outline" size={20} color={colors.accent} />
        <Text style={[pageStyles.buttonText, { color: colors.accent }]}>
          {settingReminder ? "Menyetel..." : "Ingatkan Pertandingan (10 mnt)"}
        </Text>
      </Pressable>

      {nextTeam ? (
        <Pressable
          style={[pageStyles.button, { backgroundColor: colors.accent }]}
          onPress={() =>
            router.push({ pathname: "/team/[id]", params: { id: nextTeam.id } })
          }
        >
          <Ionicons name="arrow-forward" size={20} color={colors.background} />
          <Text style={[pageStyles.buttonText, { color: colors.background }]}>
            Peringkat {position + 1}: {nextTeam.name}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        style={[
          pageStyles.button,
          { borderWidth: 1, borderColor: colors.border },
        ]}
        onPress={goBack}
      >
        <Ionicons name="arrow-back" size={20} color={colors.text} />
        <Text style={[pageStyles.buttonText, { color: colors.text }]}>
          Kembali
        </Text>
      </Pressable>
    </ScrollView>
    
  );
}


