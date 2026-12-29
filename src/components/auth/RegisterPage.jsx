import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { BookOpen, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthErrorDetails, FirebaseAuthButtons } from "@/components/auth/FirebaseAuthButtons";
import { useAuth, describeAuthError } from "@/lib/AuthContext";
import { auth, firebaseConfigured, firebaseSetupMessage, isLocalDemo } from "@/lib/firebase";

export function RegisterPage() {
  const navigate = useNavigate();
  const { user, authError: redirectError, clearAuthError } = useAuth();
  const [name, setName] = useState("");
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
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
    } catch (authError) {
      showError(describeAuthError(authError));
      setBusy(false);
    }
  };

  return (
    <AuthLayout icon={BookOpen} title="Tạo tài khoản" subtitle="Nhật ký của bạn được lưu riêng theo tài khoản Firebase.">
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
          <Label htmlFor="register-name">Tên hiển thị (không bắt buộc)</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="h-11 pl-10" disabled={!firebaseConfigured || busy} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 pl-10" disabled={!firebaseConfigured || busy} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Mật khẩu</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 pl-10" disabled={!firebaseConfigured || busy} />
          </div>
          <p className="text-xs text-muted-foreground">Mật khẩu cần ít nhất 6 ký tự.</p>
        </div>
        <Button type="submit" className="h-11 w-full rounded-xl font-medium" disabled={!firebaseConfigured || busy}>
          {busy ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Đã có tài khoản? <Link to="/login" className="font-medium text-primary hover:underline">Đăng nhập</Link>
      </p>
    </AuthLayout>
  );
}
