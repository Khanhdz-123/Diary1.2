import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getRedirectResult, onAuthStateChanged, signOut } from "firebase/auth";

const LOCAL_USER = { uid: "local-user", email: "local@diaryflow.test", displayName: "Demo local" };
const AuthContext = createContext(null);

export function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const next = theme === "light" ? "light" : "dark";
  if (next === "light") document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
  if (typeof localStorage !== "undefined") {
    localStorage.setItem("diary2-theme", next);
  }
}

function isLocalDemoUser(user) {
  return user?.uid === "local-user";
}

function describeAuthError(error) {
  const code = error?.code || "auth/unknown";
  const message = error?.message || "Không xác định được nguyên nhân.";
  return `${code}: ${message}`;
}

function isFirestoreOfflineError(error) {
  const text = `${error?.code || ""} ${error?.message || ""}`.toLocaleLowerCase();
  return error?.code === "unavailable"
    || text.includes("client is offline")
    || text.includes("failed to get document")
    || text.includes("không thể kết nối firestore");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(typeof window !== "undefined");
  const [authError, setAuthError] = useState("");
  const [firebaseRuntime, setFirebaseRuntime] = useState(null);
  const [profile, setProfile] = useState({});

  const refreshProfile = async (nextUser) => {
    if (!nextUser || isLocalDemoUser(nextUser)) return;
    try {
      const { getUserProfileSettings } = await import("@/lib/diary-store");
      const settings = await getUserProfileSettings();
      setProfile(settings);
      if (settings.theme === "light" || settings.theme === "dark") {
        applyTheme(settings.theme);
      }
    } catch (error) {
      if (!isFirestoreOfflineError(error)) {
        setAuthError(describeAuthError(error));
      }
    }
  };

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    (async () => {
      if (typeof window === "undefined") {
        setIsLoadingAuth(false);
        return;
      }

      const runtime = await import("@/lib/firebase");
      setFirebaseRuntime(runtime);

      if (runtime.isLocalDemo) {
        setUser(LOCAL_USER);
        setProfile({
          displayName: "Demo local",
          theme: typeof localStorage !== "undefined" && localStorage.getItem("diary2-theme") === "light" ? "light" : "dark",
        });
        setIsLoadingAuth(false);
        return;
      }

      if (!runtime.firebaseConfigured || !runtime.auth) {
        setIsLoadingAuth(false);
        return;
      }

      unsubscribe = onAuthStateChanged(runtime.auth, async (nextUser) => {
        if (!active) return;
        setUser(nextUser);
        setIsLoadingAuth(Boolean(nextUser));
        if (!nextUser) {
          setAuthError("");
          setIsLoadingAuth(false);
          return;
        }

        try {
          const { ensureUserDocument } = await import("@/lib/diary-store");
          await ensureUserDocument(nextUser);
          await refreshProfile(nextUser);
        } catch (error) {
          if (active && !isFirestoreOfflineError(error)) {
            setAuthError(describeAuthError(error));
          }
        } finally {
          if (active) setIsLoadingAuth(false);
        }
      });

      getRedirectResult(runtime.auth).then(async (result) => {
        if (result?.user) {
          const { linkPendingFacebookCredential } = await import("@/lib/firebase");
          const linkResult = await linkPendingFacebookCredential(result.user);
          if (linkResult.error && active) setAuthError(describeAuthError(linkResult.error));
        }
      }).catch((error) => {
        if (active) setAuthError(describeAuthError(error));
      });
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoadingAuth,
      authError,
      profile,
      clearAuthError: () => setAuthError(""),
      refreshProfile: () => refreshProfile(user),
      saveProfile: async (settings) => {
        applyTheme(settings.theme || profile.theme || "dark");
        setProfile((current) => ({ ...current, ...settings }));
        if (firebaseRuntime?.isLocalDemo) return;
        const { updateUserProfileSettings } = await import("@/lib/diary-store");
        await updateUserProfileSettings(settings);
      },
      logout: async () => {
        if (!firebaseRuntime?.auth || !firebaseRuntime.firebaseConfigured || firebaseRuntime.isLocalDemo) return;
        try {
          const { flushDiaryWrites } = await import("@/lib/diary-store");
          await flushDiaryWrites();
          await signOut(firebaseRuntime.auth);
        } catch (error) {
          setAuthError(describeAuthError(error));
          throw error;
        }
      },
    }),
    [user, isLoadingAuth, authError, profile, firebaseRuntime],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within <AuthProvider>");
  return context;
}

export { describeAuthError };
