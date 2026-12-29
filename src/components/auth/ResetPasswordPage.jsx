import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthErrorDetails } from "@/components/auth/FirebaseAuthButtons";
import { auth, firebaseConfigured, firebaseSetupMessage } from "@/lib/firebase";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const oobCode = new URLSearchParams(window.location.search).get("oobCode");
    if (!oobCode) {
      setError("Không tìm thấy mã đặt lại mật khẩu trong liên kết.");
      return;
    }
    setCode(oobCode);
    if (!firebaseConfigured || !auth) {
      setError(firebaseSetupMessage());
      return;
    }
    verifyPasswordResetCode(auth, oobCode)
      .then(() => setVerified(true))
      .catch((authError) => setError(`${authError?.code || "auth/unknown"}: ${authError?.message || "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn."}`));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (!auth || !verified) return;
    setError("");
    try {
      await confirmPasswordReset(auth, code, password);
      navigate({ to: "/login" });
    } catch (authError) {
      setError(`${authError?.code || "auth/unknown"}: ${authError?.message || "Không cập nhật được mật khẩu."}`);
    }
  };

  return (
    <AuthLayout title="Đặt lại mật khẩu" subtitle="Tạo mật khẩu mới cho tài khoản của bạn.">
      {verified && (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">Mật khẩu mới</Label>
            <Input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <Button type="submit" className="w-full">Cập nhật mật khẩu</Button>
        </form>
      )}
      <AuthErrorDetails error={error} />
      <Link to="/login" className="block text-center text-sm font-medium text-primary hover:underline">Quay lại đăng nhập</Link>
    </AuthLayout>
  );
}
