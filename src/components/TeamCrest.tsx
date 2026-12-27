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

  const shouldUseCrest = Boolean(crest) && !failed;
  const imageUri = shouldUseCrest ? crest : getFlagUrl(countryCode);

  function handleImageError() {
    setFailed(true);
  }

  return (
    <Image
      source={{ uri: imageUri }}
      style={style}
      contentFit="contain"
      onError={handleImageError}
    />
  );
}
