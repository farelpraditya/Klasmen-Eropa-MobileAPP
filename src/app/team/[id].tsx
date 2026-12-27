import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import TeamCrest from "../../components/TeamCrest";
import { pageStyles } from "../../constants/pageStyles";
import { colors } from "../../constants/styles";
import { scheduleMatchReminder } from "../../lib/notificationService";
import {
  getFavoriteTeamIds,
  saveFavoriteTeamIds,
} from "../../lib/urclubNotificationMonitor";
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
  const [favoriteLoading, setFavoriteLoading] = useState<boolean>(true);

  const team = getTeamById(id);

  // Mengambil status favorit saat halaman detail dibuka.
  useEffect(() => {
    let mounted = true;

    getFavoriteTeamIds()
      .then((ids) => {
        if (mounted) {
          setIsFavorite(ids.includes(id));
        }
      })
      .catch((error) => {
        console.error("Failed to load favorite teams:", error);
        if (mounted) {
          Alert.alert("Gagal", "Tidak dapat memuat data tim favorit.");
        }
      })
      .finally(() => {
        if (mounted) {
          setFavoriteLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  // Menambah atau menghapus tim dari daftar favorit.
  async function handleToggleFavorite() {
    if (!team || favoriteLoading) return;

    try {
      const ids = await getFavoriteTeamIds();

      const next = ids.includes(team.id)
        ? ids.filter((favoriteId) => favoriteId !== team.id)
        : [...ids, team.id];

      await saveFavoriteTeamIds(next);

      setIsFavorite(next.includes(team.id));

      Alert.alert(
        next.includes(team.id)
          ? "Ditambahkan ke Favorit"
          : "Dihapus dari Favorit",
        next.includes(team.id)
          ? `${team.name} sekarang dipantau untuk perubahan peringkat.`
          : `${team.name} tidak lagi dipantau sebagai tim favorit.`,
      );
    } catch (error) {
      console.error("Failed to update favorite team:", error);
      Alert.alert("Gagal", "Tidak dapat memperbarui daftar tim favorit.");
    }
  }

  // Menjadwalkan pengingat pertandingan.
  async function handleSetReminder() {
    if (!team || settingReminder) return;

    setSettingReminder(true);

    try {
      // Notifikasi lokal membawa payload agar _layout.tsx
      // dapat mengarahkan pengguna ke halaman detail tim.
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
          {
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          },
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

      {/* Tombol favorit */}
      <Pressable
        style={[
          pageStyles.button,
          { backgroundColor: isFavorite ? colors.out : colors.cardAlt },
        ]}
        onPress={() => void handleToggleFavorite()}
        disabled={favoriteLoading}
      >
        <Ionicons
          name={isFavorite ? "heart" : "heart-outline"}
          size={20}
          color="white"
        />

        <Text style={[pageStyles.buttonText, { color: "white" }]}>
          {favoriteLoading
            ? "Memuat..."
            : isFavorite
              ? "Hapus dari Favorit"
              : "Tambah ke Favorit"}
        </Text>
      </Pressable>

      {/* Tombol pengingat pertandingan */}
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

      {/* Navigasi ke tim berikutnya */}
      {nextTeam ? (
        <Pressable
          style={[pageStyles.button, { backgroundColor: colors.accent }]}
          onPress={() =>
            router.push({
              pathname: "/team/[id]",
              params: { id: nextTeam.id },
            })
          }
        >
          <Ionicons name="arrow-forward" size={20} color={colors.background} />

          <Text style={[pageStyles.buttonText, { color: colors.background }]}>
            Peringkat {position + 1}: {nextTeam.name}
          </Text>
        </Pressable>
      ) : null}

      {/* Tombol kembali */}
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
