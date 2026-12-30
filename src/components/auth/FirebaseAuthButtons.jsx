import { useState } from "react";
import { FacebookAuthProvider, GoogleAuthProvider, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { Facebook, Globe } from "lucide-react";
import { auth, firebaseConfigured, linkPendingFacebookCredential, storePendingFacebookCredential } from "@/lib/firebase";
import { describeAuthError } from "@/lib/AuthContext";

const IN_APP_BROWSER_PATTERN = /FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|Zalo|ZaloApp|;\s*wv\)/i;

export function isInAppBrowser() {
  return typeof navigator !== "undefined" && IN_APP_BROWSER_PATTERN.test(navigator.userAgent);
}

export function FirebaseAuthButtons({ onError, disabled = false }) {
  const [busyProvider, setBusyProvider] = useState("");

  const beginProviderSignIn = (providerName) => {
    if (!firebaseConfigured || !auth) {
      onError("Chưa cấu hình Firebase. Hãy điền các biến VITE_FIREBASE_* trong .env.");
      return;
    }

    const provider = providerName === "google" ? new GoogleAuthProvider() : new FacebookAuthProvider();
    if (providerName === "facebook") provider.addScope("email");
    setBusyProvider(providerName);

    signInWithPopup(auth, provider).then(async (result) => {
      setBusyProvider("");
      if (providerName === "google") {
        const linkResult = await linkPendingFacebookCredential(result.user);
        if (linkResult.error) onError(describeAuthError(linkResult.error));
      }
    }).catch((error) => {
      if (error?.code === "auth/account-exists-with-different-credential" && providerName === "facebook") {
        storePendingFacebookCredential(error);
        setBusyProvider("");
        onError("Tài khoản Facebook dùng email đã tồn tại. Hãy đăng nhập bằng Google bằng đúng email đó để liên kết hai tài khoản.");
        return;
      }
      if (error?.code === "auth/popup-blocked") {
        signInWithRedirect(auth, provider).catch((redirectError) => {
          setBusyProvider("");
          onError(describeAuthError(redirectError));
        });
        return;
      }
      setBusyProvider("");
      onError(describeAuthError(error));
    });
  };

  return (
    <div className="space-y-3">
      {isInAppBrowser() && (
        <p role="status" className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm leading-relaxed text-foreground">
          Bạn đang mở trong trình duyệt tích hợp của ứng dụng. Nếu đăng nhập không mở được, hãy mở trang này bằng Chrome hoặc Safari.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={disabled || Boolean(busyProvider)}
          onClick={() => beginProviderSignIn("google")}
          className="ember-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-sm transition-colors hover:border-primary/50 disabled:opacity-50"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          {busyProvider === "google" ? "Đang mở…" : "Google"}
        </button>
        <button
          type="button"
          disabled={disabled || Boolean(busyProvider)}
          onClick={() => beginProviderSignIn("facebook")}
          className="ember-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-sm transition-colors hover:border-primary/50 disabled:opacity-50"
        >
          <Facebook className="h-4 w-4" aria-hidden="true" />
          {busyProvider === "facebook" ? "Đang mở…" : "Facebook"}
        </button>
      </div>
    </div>
  );
}

export function AuthErrorDetails({ error }) {
  if (!error) return null;
  return (
    <pre role="alert" className="overflow-auto whitespace-pre-wrap break-words rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs leading-relaxed text-foreground">
      {error}
    </pre>
  );
}
