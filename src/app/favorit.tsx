import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { supabase } from "../lib/supabase";

export default function Favorit() {
  const [data, setData] = useState<any[]>([]);
  const [nama, setNama] = useState("");

  const load = async () => {
    const { data } = await supabase.from("favorit").select("*");
    setData(data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const tambah = async () => {
    if (!nama.trim()) return;
    await supabase.from("favorit").insert({ nama_tim: nama.trim() });
    setNama("");
    load();
  };

  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: "#0b0f1a" }}>
      <TextInput
        value={nama}
        onChangeText={setNama}
        placeholder="Nama tim"
        placeholderTextColor="#888"
        style={{
          color: "#fff",
          borderWidth: 1,
          borderColor: "#888",
          padding: 10,
        }}
      />
      <Pressable
        onPress={tambah}
        style={{ backgroundColor: "#3b82f6", padding: 12, marginVertical: 8 }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>Tambah</Text>
      </Pressable>

      {data.map((item) => (
        <Text key={item.id} style={{ color: "#fff", padding: 8 }}>
          ⭐ {item.nama_tim}
        </Text>
      ))}
    </View>
  );
}
