import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { diaryStore } from "@/lib/diary-store";
import EmotionRibbon from "@/components/EmotionRibbon";
import TodayHero from "@/components/TodayHero";
import { EMOTION_ORDER, EMOTIONS } from "@/lib/emotions";
import { todayISO } from "@/lib/entry-utils";
export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Nhật Ký · Hôm nay" }] }),
  component: HomePage,
});
function HomePage() {
  const navigate = useNavigate();
  const today = todayISO();
  const currentYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(currentYear);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const page = await diaryStore.entities.Entry.list({ sort: "date", limit: 400 });
        if (alive) setEntries(page?.items || []);
      } catch {
        if (alive) setLoadError("Không tải được nhật ký. Kiểm tra kết nối Firestore và quyền truy cập rồi thử lại.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);
  const yearEntries = useMemo(
    () => entries.filter((entry) => String(entry.date || "").startsWith(`${year}-`)),
    [entries, year],
  );
  const emotionByDate = useMemo(() => {
    const map = {};
    yearEntries.forEach((e) => { if (e?.date && e?.emotion) map[e.date] = e.emotion; });
    return map;
  }, [yearEntries]);
  const titleByDate = useMemo(() => {
    const map = {};
    yearEntries.forEach((e) => { if (e?.date && e?.title) map[e.date] = e.title; });
    return map;
  }, [yearEntries]);
  const todayEntry = useMemo(() => entries.find((e) => e.date === today) || null, [entries, today]);
  const counts = useMemo(() => {
    const c = {};
    yearEntries.forEach((e) => { if (e?.emotion) c[e.emotion] = (c[e.emotion] || 0) + 1; });
    return c;
  }, [yearEntries]);
  const earliestEntryYear = useMemo(() => {
    const years = entries
      .map((entry) => Number(String(entry.date || "").slice(0, 4)))
      .filter((value) => Number.isInteger(value));
    return years.length ? Math.min(...years, currentYear - 10) : currentYear - 10;
  }, [entries, currentYear]);
  const yearOptions = useMemo(() => {
    const options = [];
    for (let value = currentYear; value >= earliestEntryYear; value--) options.push(value);
    return options;
  }, [currentYear, earliestEntryYear]);
  return (
    <div>
      {loadError && <p role="alert" className="mx-auto mt-6 max-w-6xl px-6 text-sm text-destructive md:px-12">{loadError}</p>}
      <TodayHero today={today} entry={todayEntry} />
      <section className="mt-2">
        <div className="mx-auto flex w-full max-w-6xl items-end justify-between px-6 md:px-12">
          <div className="flex items-center gap-2">
            <h2 className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground">Lịch cảm xúc</h2>
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              aria-label="Chọn năm lịch cảm xúc"
              className="ember-focus rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground outline-none"
            >
              {yearOptions.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <span className="hidden text-xs text-muted-foreground md:inline">{loading ? "Đang tải…" : "Chạm vào một ô để mở ngày đó"}</span>
        </div>
        <div className="mt-4">
          <EmotionRibbon year={year} emotionByDate={emotionByDate} titleByDate={titleByDate} today={today} onSelect={(date) => navigate({ to: "/entry/$date", params: { date } })} />
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-6 pb-10 md:px-12">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {EMOTION_ORDER.map((key) => {
            const emo = EMOTIONS[key];
            return (
              <button key={key} type="button" onClick={() => navigate({ to: "/emotions" })} className="ember-focus flex items-center gap-3 rounded-2xl border border-border/70 bg-card/60 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-card">
                <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: emo.color, boxShadow: `0 0 12px rgba(${emo.rgb}, 0.45)` }} />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-foreground">{emo.label}</span>
                  <span className="block text-xs text-muted-foreground">{counts[key] || 0} ngày</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}