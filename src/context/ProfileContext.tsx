import { File, Paths } from "expo-file-system";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "./AuthContext";

interface ProfileContextType {
  photoUri: string | null;
  savePhoto: (cameraUri: string) => void;
  removePhoto: () => void;
}

const ProfileContext = createContext<ProfileContextType | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const getProfileFile = useCallback(() => {
    if (!user) return null;
    return new File(Paths.document, `profile-${user.id}.jpg`);
  }, [user]);

  const savePhoto = useCallback(
    (cameraUri: string) => {
      const target = getProfileFile();
      if (!target) return;
      if (target.exists) target.delete();
      new File(cameraUri).copy(target);
      setPhotoUri(`${target.uri}?t=${Date.now()}`);
    },
    [getProfileFile],
  );

  const removePhoto = useCallback(() => {
    const target = getProfileFile();
    if (target?.exists) target.delete();
    setPhotoUri(null);
  }, [getProfileFile]);

  useEffect(() => {
    const target = getProfileFile();
    setPhotoUri(target?.exists ? `${target.uri}?t=${Date.now()}` : null);
  }, [getProfileFile]);

  return (
    <ProfileContext.Provider value={{ photoUri, savePhoto, removePhoto }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx)
    throw new Error("useProfile harus dipakai di dalam ProfileProvider");
  return ctx;
}
