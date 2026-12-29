import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthErrorDetails } from "@/components/auth/FirebaseAuthButtons";
import { auth, firebaseConfigured, firebaseSetupMessage } from "@/lib/firebase";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!firebaseConfigured || !auth) {
      setError(firebaseSetupMessage());
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSent(true);
    } catch (authError) {
      setError(`${authError?.code || "auth/unknown"}: ${authError?.message || "Không gửi được email đặt lại mật khẩu."}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Quên mật khẩu?" subtitle="Nhập email để nhận liên kết đặt lại mật khẩu.">
      {sent ? (
        <p role="status" className="rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm leading-relaxed">
          Nếu email đã đăng ký, Firebase sẽ gửi hướng dẫn đặt lại mật khẩu.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email</Label>
            <Input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <AuthErrorDetails error={error} />
          {!firebaseConfigured && <p className="text-sm text-muted-foreground">{firebaseSetupMessage()}</p>}
          <Button type="submit" className="w-full" disabled={busy || !firebaseConfigured}>
            {busy ? "Đang gửi…" : "Gửi liên kết"}
          </Button>
        </form>
      )}
      <Link to="/login" className="block text-center text-sm font-medium text-primary hover:underline">Quay lại đăng nhập</Link>
    </AuthLayout>
  );
}
