import type { AudioSource } from "expo-audio";

export type Track = {
  id: string;
  title: string;
  artist: string;
  source: AudioSource;
};

export const tracks: Track[] = [
  {
    id: "piala-dunia-2022",
    title: "Piala Dunia 2022",
    artist: "FIFA World Cup Qatar 2022",
    source: require("../../assets/music/piala-dunia-2022.mp3"),
  },
  {
    id: "magic-in-the-air",
    title: "Magic in the Air",
    artist: "Magic System ft. Chawki",
    source: require("../../assets/music/magic-in-the-air.mp3"),
  },
];
