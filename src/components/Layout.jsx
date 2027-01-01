import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Palette, Search, UserRound } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { isLocalDemo } from "@/lib/firebase";
import { cn } from "@/lib/utils";
const NAV = [
  { to: "/", label: "Hôm nay", icon: "today" },
  { to: "/emotions", label: "Cảm xúc", icon: "emotions" },
  { to: "/search", label: "Tìm kiếm", icon: "search" },
];
function NavIcon({ kind, className }) {
  if (kind === "emotions") return <Palette className={className} />;
  if (kind === "search") return <Search className={className} />;
  return <span className={cn("inline-block h-2 w-2 rounded-full bg-current", className)} />;
}
export default function Layout() {
  const { user, logout, profile, authError, clearAuthError } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6 md:px-12">
          <Link to="/" className="ember-focus group flex items-baseline gap-2 rounded-sm">
            <span className="font-heading text-2xl font-medium italic tracking-tight text-foreground">Nhật Ký</span>
            <span className="h-1.5 w-1.5 rounded-full bg-primary transition-transform duration-300 group-hover:scale-150" />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className={cn("ember-focus rounded-full px-4 py-2 text-sm transition-colors", isActive(item.to) ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/account"
              className="ember-focus flex max-w-[190px] items-center gap-2 rounded-full border border-border/70 px-2 py-1.5 transition-colors hover:border-primary/50 hover:bg-card"
              aria-label="Quản lý tài khoản"
            >
              {profile?.avatarDataUrl ? (
                <img src={profile.avatarDataUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : user?.photoURL ? (
                <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-medium text-primary">
                  {(profile?.displayName || user?.displayName || user?.email || "N").charAt(0).toLocaleUpperCase()}
                </span>
              )}
              <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                {isLocalDemo ? "Dữ liệu lưu trên máy" : profile?.displayName || user?.displayName || user?.email}
              </span>
              <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground sm:hidden" />
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 pb-24 md:pb-10">
        {authError && (
          <div role="alert" className="mx-auto mt-4 flex max-w-6xl items-start justify-between gap-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground">
            <span className="break-words">{authError}</span>
            <button type="button" onClick={clearAuthError} className="shrink-0 text-muted-foreground hover:text-foreground">Đóng</button>
          </div>
        )}
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/90 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-3">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className={cn("ember-focus flex flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-wider transition-colors", isActive(item.to) ? "text-primary" : "text-muted-foreground")}>
              <NavIcon kind={item.icon} className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}