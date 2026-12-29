import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { BookOpen, Loader2, Mail, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthErrorDetails, FirebaseAuthButtons } from "@/components/auth/FirebaseAuthButtons";
import { useAuth, describeAuthError } from "@/lib/AuthContext";
import { auth, firebaseConfigured, firebaseSetupMessage, isLocalDemo } from "@/lib/firebase";

export function LoginPage() {
  const navigate = useNavigate();
  const { user, isLoadingAuth, authError: redirectError, clearAuthError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isLocalDemo || user) navigate({ to: "/" });
  }, [isLocalDemo, user, navigate]);

  const showError = (message) => {
    setError(message);
    clearAuthError();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!firebaseConfigured || !auth) {
      showError(firebaseSetupMessage());
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (authError) {
      showError(describeAuthError(authError));
      setBusy(false);
    }
  };

  return (
    <AuthLayout icon={BookOpen} title="Chào mừng trở lại" subtitle="Đăng nhập để mở lại những trang nhật ký của bạn.">
      {isLoadingAuth && <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Đang kiểm tra phiên đăng nhập…</p>}
      {!firebaseConfigured && !isLocalDemo && (
        <p role="alert" className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm leading-relaxed">{firebaseSetupMessage()}</p>
      )}
      <AuthErrorDetails error={error || redirectError} />
      <FirebaseAuthButtons disabled={!firebaseConfigured || busy} onError={showError} />
      <div className="flex items-center gap-3 py-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> hoặc email <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 pl-10" disabled={!firebaseConfigured || busy} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="login-password">Mật khẩu</Label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">Quên mật khẩu?</Link>
          </div>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 pl-10" disabled={!firebaseConfigured || busy} />
          </div>
        </div>
        <Button type="submit" className="h-11 w-full rounded-xl font-medium" disabled={!firebaseConfigured || busy}>
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Chưa có tài khoản? <Link to="/register" className="font-medium text-primary hover:underline">Tạo tài khoản</Link>
      </p>
    </AuthLayout>
  );
}
