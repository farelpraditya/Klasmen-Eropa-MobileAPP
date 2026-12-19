import { Image } from "expo-image";
import { useState } from "react";
import { ImageStyle, StyleProp } from "react-native";
import { getFlagUrl } from "../utils/standings";

interface TeamCrestProps {
  crest?: string;
  countryCode: string;
  style?: StyleProp<ImageStyle>;
}

export default function TeamCrest({
  crest,
  countryCode,
  style,
}: TeamCrestProps) {
  const [failed, setFailed] = useState(false);
  const useCrest = !!crest && !failed;

  return (
    <Image
      source={{ uri: useCrest ? crest : getFlagUrl(countryCode) }}
      style={style}
      contentFit="contain"
      onError={() => setFailed(true)}
    />
  );
}
