import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Track, tracks } from "../data/tracks";
import { useAuth } from "./AuthContext";

interface MusicContextType {
  currentTrack: Track;
  currentIndex: number;
  isPlaying: boolean;
  position: number;
  duration: number;
  togglePlay: () => void;
  selectTrack: (index: number) => void;
  nextTrack: () => void;
  miniHidden: boolean;
  setMiniHidden: (hidden: boolean) => void;
}

const MusicContext = createContext<MusicContextType | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [miniHidden, setMiniHidden] = useState<boolean>(false);
  const player = useAudioPlayer(tracks[0].source);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId) {
      player.play();
    } else {
      player.pause();
      player.seekTo(0).catch(() => {});
    }
  }, [userId]);

  useEffect(() => {
    if (!status.didJustFinish) return;
    const next = (currentIndex + 1) % tracks.length;
    player.replace(tracks[next].source);
    setCurrentIndex(next);
    player.play();
  }, [status.didJustFinish]);

  const togglePlay = useCallback(() => {
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  }, [player, status.playing]);

  const selectTrack = useCallback(
    (index: number) => {
      if (index < 0 || index >= tracks.length) return;
      if (index === currentIndex) {
        togglePlay();
        return;
      }
      player.replace(tracks[index].source);
      setCurrentIndex(index);
      player.play();
    },
    [currentIndex, player, togglePlay],
  );

  const nextTrack = useCallback(() => {
    selectTrack((currentIndex + 1) % tracks.length);
  }, [currentIndex, selectTrack]);
  return (
    <MusicContext.Provider
      value={{
        currentTrack: tracks[currentIndex],
        currentIndex,
        isPlaying: status.playing,
        position: status.currentTime,
        duration: status.duration,
        togglePlay,
        selectTrack,
        nextTrack,
        miniHidden,
        setMiniHidden,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error("useMusic harus dipakai di dalam MusicProvider");
  return ctx;
}
