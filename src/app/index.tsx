
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import LeagueTable from "../components/LeagueTable";
import { pageStyles } from "../constants/pageStyles";
import { colors, styles } from "../constants/styles";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { leagues, replaceLeagueTeams, teams } from "../data/standings";
import { startUclNotificationMonitor } from "../lib/urclubNotificationMonitor";
import { fetchTeams } from "../services/footballService";
import type { FilterId } from "../types";

const filterTabs: { id: FilterId; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "ucl", label: "UCL" },
  { id: "uel", label: "UEL" },
];

export default function Index() {
  const { user, signOut } = useAuth();
  const { photoUri } = useProfile();
  const router = useRouter();

  const [selectedFilter, setSelectedFilter] = useState<FilterId>("all");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [fromApi, setFromApi] = useState<boolean>(false);
  const [dataVersion, setDataVersion] = useState<number>(0);
  const [signingOut, setSigningOut] = useState<boolean>(false);

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ??
    user?.email ??
    "Pengguna";

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();
    } catch (error) {
      console.error("Logout failed:", error);

      Alert.alert(
        "Gagal Keluar",
        "Terjadi kesalahan saat mencoba keluar. Silakan coba lagi.",
      );
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    setSearch("");
  }, [selectedFilter]);

  // Mengambil data klasemen dan menjalankan monitor notifikasi.
  useEffect(() => {
    let active = true;
    let stopMonitor: (() => void) | undefined;

    void startUclNotificationMonitor()
      .then((stop) => {
        if (!active) {
          stop();
          return;
        }

        stopMonitor = stop;
      })
      .catch((error) => {
        console.error(
          "Failed to start UCL notification monitor:",
          error,
        );
      });

    const tasks = leagues.map((league) =>
      fetchTeams(league.id)
        .then((result) => {
          if (!active) {
            return { loaded: false, error: null };
          }

          if (result.length > 0) {
            replaceLeagueTeams(league.id, result);

            return { loaded: true, error: null };
          }

          return { loaded: false, error: null };
        })
        .catch((err) => ({
          loaded: false,
          error: `${league.name}: ${String(err)}`,
        })),
    );

    Promise.all(tasks)
      .then((results) => {
        if (!active) return;

        setFromApi(results.some((result) => result.loaded));

        setErrors(
          results
            .map((result) => result.error)
            .filter((error): error is string => error !== null),
        );

        setDataVersion((version) => version + 1);
      })
      .catch((error) => {
        if (!active) return;

        console.error("Failed to load league data:", error);

        setErrors(["Gagal mengambil data klasemen. Silakan coba lagi."]);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      stopMonitor?.();
    };
  }, []);

  const visibleLeagues =
    selectedFilter === "all"
      ? leagues
      : leagues.filter((league) => league.id === selectedFilter);

  let listHeader: React.ReactElement | undefined;

  if (loading) {
    listHeader = (
      <ActivityIndicator
        size="small"
        color={colors.accent}
        style={{ marginBottom: 12 }}
      />
    );
  } else if (errors.length > 0) {
    listHeader = (
      <View style={{ marginBottom: 12 }}>
        {errors.map((message) => (
          <Text key={message} style={styles.footerText}>
            {message}
          </Text>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header profil, notifikasi, dan logout */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: colors.muted,
        }}
      >
        <Pressable
          onPress={() => router.push("/profile" as Href)}
          style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
        >
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={{ width: 28, height: 28, borderRadius: 14 }}
            />
          ) : (
            <Ionicons name="person-circle" size={28} color={colors.accent} />
          )}

          <Text
            numberOfLines={1}
            style={[styles.statText, { marginLeft: 8, flex: 1 }]}
          >
            {displayName}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/notifikasi" as Href)}
          style={{ paddingHorizontal: 10, paddingVertical: 6 }}
        >
          <Ionicons
            name="notifications-outline"
            size={22}
            color={colors.accent}
          />
        </Pressable>

        <Pressable
          onPress={handleSignOut}
          disabled={signingOut}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 10,
            paddingVertical: 6,
            opacity: signingOut ? 0.5 : 1,
          }}
        >
          {signingOut ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <>
              <Ionicons
                name="log-out-outline"
                size={18}
                color={colors.accent}
              />
              <Text style={[styles.statText, { marginLeft: 4 }]}>
                Keluar
              </Text>
            </>
          )}
        </Pressable>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <Ionicons name="football" size={30} color={colors.accent} />
          </View>

          <View>
            <Text style={styles.heroTitle}>Klasemen Eropa</Text>
            <Text style={styles.heroSubtitle}>
              Champions League & Europa League
            </Text>
          </View>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.statChip}>
            <Ionicons name="trophy" size={14} color={colors.accent} />
            <Text style={styles.statText}>{leagues.length} Liga</Text>
          </View>

          <View style={styles.statChip}>
            <Ionicons name="people" size={14} color={colors.accent} />
            <Text style={styles.statText}>{teams.length} Tim</Text>
          </View>
        </View>
      </View>

      {/* Pencarian dan filter */}
      <View style={pageStyles.filterBox}>
        <TextInput
          style={pageStyles.searchInput}
          placeholder="Cari tim..."
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
        />

        <View style={pageStyles.tabRow}>
          {filterTabs.map((tab) => (
            <Pressable
              key={tab.id}
              style={[
                pageStyles.tab,
                selectedFilter === tab.id ? pageStyles.tabActive : null,
              ]}
              onPress={() => setSelectedFilter(tab.id)}
            >
              <Text
                style={[
                  pageStyles.tabText,
                  selectedFilter === tab.id ? pageStyles.tabTextActive : null,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Daftar klasemen */}
      <FlatList
        data={visibleLeagues}
        extraData={`${search}-${dataVersion}`}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LeagueTable
            key={`${item.id}-${dataVersion}`}
            league={item}
            search={search}
          />
        )}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={listHeader}
        ListFooterComponent={
          <Text style={styles.footerText}>
            {fromApi ? "Data football-data.org" : "Data dummy"} · tekan baris
            tim untuk detail
          </Text>
        }
      />
    </View>
  );
}
