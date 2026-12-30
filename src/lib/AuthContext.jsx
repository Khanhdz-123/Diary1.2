import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getRedirectResult, onAuthStateChanged, signOut } from "firebase/auth";

const LOCAL_USER = { uid: "local-user", email: "local@diaryflow.test", displayName: "Demo local" };
const AuthContext = createContext(null);

function describeAuthError(error) {
  const code = error?.code || "auth/unknown";
  const message = error?.message || "Không xác định được nguyên nhân.";
  return `${code}: ${message}`;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(typeof window !== "undefined");
  const [authError, setAuthError] = useState("");
  const [firebaseRuntime, setFirebaseRuntime] = useState(null);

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
        } catch (error) {
          if (active) setAuthError(describeAuthError(error));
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
      clearAuthError: () => setAuthError(""),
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
    [user, isLoadingAuth, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within <AuthProvider>");
  return context;
}

export { describeAuthError };
