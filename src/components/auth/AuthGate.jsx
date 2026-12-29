import { redirect } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";

export async function requireSignedIn({ location }) {
  if (typeof window === "undefined") {
    throw redirect({ to: "/login", search: { returnTo: location.href, from_url: location.href }, reloadDocument: true });
  }

  const { auth, firebaseConfigured, isLocalDemo } = await import("@/lib/firebase");
  if (isLocalDemo) return { user: { uid: "local-user", displayName: "Demo local" } };
  if (firebaseConfigured && auth) {
    await auth.authStateReady();
    if (auth.currentUser) return { user: auth.currentUser };
  }
  throw redirect({ to: "/login", search: { returnTo: location.href, from_url: location.href }, reloadDocument: true });
}

export function AuthGateError({ error }) {
  return <DefaultCatchBoundary error={error} />;
}