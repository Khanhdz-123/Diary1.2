import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LogOut, RotateCcw, Upload } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { compressAvatarImage } from "@/lib/image-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authed/account")({
  head: () => ({ meta: [{ title: "Quản lý tài khoản · Nhật Ký" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, profile, saveProfile, logout, refreshProfile } = useAuth();
  const fileRef = useRef(null);
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || "");
  const [theme, setTheme] = useState(profile?.theme === "light" ? "light" : "dark");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile?.displayName) setDisplayName(profile.displayName);
    if (profile?.theme) setTheme(profile.theme);
  }, [profile]);

  const handleAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const avatarDataUrl = await compressAvatarImage(file);
      await saveProfile({ avatarDataUrl });
      await refreshProfile();
      setMessage("Đã cập nhật ảnh đại diện.");
    } catch (captureError) {
      setError(captureError?.message || "Không thể xử lý ảnh đại diện.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const handleSaveName = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveProfile({ displayName: displayName.trim() });
      await refreshProfile();
      setMessage("Đã lưu tên hiển thị.");
    } catch (saveError) {
      setError(saveError?.message || "Không lưu được tên hiển thị.");
    } finally {
      setBusy(false);
    }
  };

  const handleTheme = async (nextTheme) => {
    setTheme(nextTheme);
    setBusy(true);
    setError("");
    try {
      await saveProfile({ theme: nextTheme });
    } catch (saveError) {
      setError(saveError?.message || "Không lưu được giao diện.");
    } finally {
      setBusy(false);
    }
  };

  const restoreAvatar = async () => {
    setBusy(true);
    setError("");
    try {
      await saveProfile({ avatarDataUrl: "" });
      await refreshProfile();
      setMessage("Đã khôi phục ảnh mặc định.");
    } catch (saveError) {
      setError(saveError?.message || "Không khôi phục được ảnh.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      window.location.assign("/login");
    } catch (logoutError) {
      setError(logoutError?.message || "Không thể đăng xuất.");
    }
  };

  const initial = (profile?.displayName || user?.displayName || user?.email || "N").charAt(0).toLocaleUpperCase();

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-28 pt-8 md:px-8 md:pt-12">
      <p className="text-[11px] uppercase tracking-[0.28em] text-muted-foreground">Tài khoản</p>
      <h1 className="mt-2 font-heading text-3xl font-light text-foreground md:text-4xl">Quản lý tài khoản</h1>

      {(message || error) && (
        <p role={error ? "alert" : "status"} className={`mt-5 rounded-xl border p-3 text-sm ${error ? "border-destructive/40 bg-destructive/10" : "border-primary/30 bg-primary/10"}`}>
          {error || message}
        </p>
      )}

      <section className="mt-7 rounded-2xl border border-border/70 bg-card/60 p-5">
        <h2 className="font-heading text-xl font-light text-foreground">Ảnh đại diện</h2>
        <div className="mt-4 flex items-center gap-4">
          {profile?.avatarDataUrl ? (
            <img src={profile.avatarDataUrl} alt="Ảnh đại diện" className="h-20 w-20 rounded-full object-cover" />
          ) : user?.photoURL ? (
            <img src={user.photoURL} alt="Ảnh đại diện" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-3xl font-medium text-primary">{initial}</span>
          )}
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload className="mr-2 h-4 w-4" /> Đổi ảnh đại diện
            </Button>
            <Button type="button" variant="ghost" onClick={restoreAvatar} disabled={busy}>
              <RotateCcw className="mr-2 h-4 w-4" /> Khôi phục ảnh mặc định
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-border/70 bg-card/60 p-5">
        <h2 className="font-heading text-xl font-light text-foreground">Tên hiển thị</h2>
        <form onSubmit={handleSaveName} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 space-y-2">
            <Label htmlFor="display-name">Tên hiển thị</Label>
            <Input id="display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} />
          </div>
          <Button type="submit" className="mt-auto sm:mb-0" disabled={busy}>Lưu tên</Button>
        </form>
      </section>

      <section className="mt-4 rounded-2xl border border-border/70 bg-card/60 p-5">
        <h2 className="font-heading text-xl font-light text-foreground">Giao diện</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" aria-pressed={theme === "dark"} onClick={() => handleTheme("dark")} className={`ember-focus rounded-xl border p-3 text-left ${theme === "dark" ? "border-primary/60" : "border-border"}`}>
            <div className="h-20 rounded-lg border border-[#332d27] bg-[#141210] p-3">
              <div className="h-2 w-16 rounded bg-[#C27847]" />
              <div className="mt-3 h-2 w-24 rounded bg-[#e8e2da]/70" />
              <div className="mt-2 h-2 w-20 rounded bg-[#a99e90]/50" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">Mặc định (Tối ấm)</p>
          </button>
          <button type="button" aria-pressed={theme === "light"} onClick={() => handleTheme("light")} className={`ember-focus rounded-xl border p-3 text-left ${theme === "light" ? "border-primary/60" : "border-border"}`}>
            <div className="h-20 rounded-lg border border-[#E6DDD1] bg-[#FAF7F2] p-3">
              <div className="h-2 w-16 rounded bg-[#B86835]" />
              <div className="mt-3 h-2 w-24 rounded bg-[#1E1B18]/70" />
              <div className="mt-2 h-2 w-20 rounded bg-[#6B6056]/50" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">Sáng (Giấy ấm)</p>
          </button>
        </div>
      </section>

      <button type="button" onClick={handleLogout} className="ember-focus mt-6 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:text-foreground">
        <LogOut className="h-4 w-4" /> Đăng xuất
      </button>
    </div>
  );
}
