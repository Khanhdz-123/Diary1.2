import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { diaryStore } from "@/lib/diary-store";
import { EMOTION_ORDER, EMOTIONS, getEmotion } from "@/lib/emotions";
import { formatDateVN, makeSnippet } from "@/lib/entry-utils";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/_authed/emotions")({
  head: () => ({ meta: [{ title: "Cảm xúc · Nhật Ký" }] }),
  component: EmotionsPage,
});
function EmotionsPage() {
  const [counts, setCounts] = useState({});
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await diaryStore.entities.Entry.aggregate({ groupBy: "emotion" });
        const c = {};
        (res?.rows || []).forEach((row) => { if (row?.emotion) c[row.emotion] = row.count || 0; });
        if (alive) setCounts(c);
      } catch {
        try {
          const page = await diaryStore.entities.Entry.list({ sort: "-date", limit: 500 });
          const c = {};
          (page?.items || []).forEach((e) => { if (e.emotion) c[e.emotion] = (c[e.emotion] || 0) + 1; });
          if (alive) setCounts(c);
        } catch (error) { if (alive) { setCounts({}); setLoadError(error?.message || "Không tải được thống kê cảm xúc."); } }
      } finally { if (alive) setLoadingCounts(false); }
    })();
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!selected) { setItems([]); return undefined; }
    let alive = true;
    setLoadingItems(true);
    (async () => {
      try {
        const page = await diaryStore.entities.Entry.filter({ emotion: selected }, { sort: "-date", limit: 100 });
        if (alive) setItems(page?.items || []);
      } catch (error) {
        if (alive) setLoadError(error?.message || "Không tải được các trang theo cảm xúc.");
      } finally { if (alive) setLoadingItems(false); }
    })();
    return () => { alive = false; };
  }, [selected]);
  const selectedEmo = selected ? getEmotion(selected) : null;
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 md:px-12 md:py-14">
      {loadError && <p role="alert" className="mb-5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">{loadError}</p>}
      <p className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground">Nhìn lại theo cảm xúc</p>
      <h1 className="mt-3 max-w-2xl font-heading text-4xl font-light leading-tight tracking-tight md:text-5xl">Có những ngày cùng mang một cảm xúc.</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">Chọn một cảm xúc để gom những ngày ấy lại với nhau. Chạm vào một trang để đọc lại.</p>
      <div className="mt-8 flex flex-wrap gap-2">
        {EMOTION_ORDER.map((key) => {
          const emo = EMOTIONS[key];
          const active = selected === key;
          const dimmed = selected && !active;
          return (
            <button key={key} type="button" onClick={() => setSelected(active ? null : key)} aria-pressed={active} className={cn("ember-focus group inline-flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm transition-all duration-300", active ? "text-foreground" : "border-border/70 text-muted-foreground hover:text-foreground", dimmed && "opacity-45 hover:opacity-100")} style={active ? { borderColor: `rgba(${emo.rgb}, 0.75)`, backgroundColor: `rgba(${emo.rgb}, 0.16)`, boxShadow: `0 0 28px rgba(${emo.rgb}, 0.22)` } : undefined}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: emo.color, boxShadow: active ? `0 0 12px rgba(${emo.rgb}, 0.9)` : undefined }} />
              {emo.label}
              <span className="text-xs text-muted-foreground">{loadingCounts ? "…" : counts[key] || 0}</span>
            </button>
          );
        })}
      </div>
      {!selected && (
        <div className="mt-12 rounded-3xl border border-dashed border-border/80 px-6 py-14 text-center">
          <p className="font-heading text-2xl font-light text-foreground/80">Một cảm xúc, vài tháng của bạn</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Những ngày <span className="text-[#D9A05B]">vui</span>, <span className="text-[#B5675E]">yêu thương</span>, <span className="text-[#8A9078]">bình yên</span>, <span className="text-[#7A93A8]">buồn</span> hay <span className="text-[#B96E43]">giận</span> đều đang chờ được gom lại ở đây.
          </p>
        </div>
      )}
      {selected && (
        <div className="mt-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-heading text-2xl font-light" style={{ color: selectedEmo.color }}>
              {selectedEmo.label}
              <span className="ml-3 font-body text-sm text-muted-foreground">{loadingItems ? "đang gom…" : `${items.length} trang`}</span>
            </h2>
            <button type="button" onClick={() => setSelected(null)} className="ember-focus rounded-full text-xs text-muted-foreground hover:text-foreground">Xem tất cả cảm xúc</button>
          </div>
          {loadingItems ? (
            <div className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3">{[0, 1, 2, 3, 4, 5].map((i) => (<div key={i} className="mb-4 h-36 break-inside-avoid animate-pulse rounded-2xl border border-border/60 bg-card/50" />))}</div>
          ) : items.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-border/70 bg-card/40 px-6 py-12 text-center">
              <p className="font-heading text-xl font-light text-foreground/80">Chưa có ngày nào mang cảm xúc này</p>
              <p className="mt-2 text-sm text-muted-foreground">Khi bạn viết một trang và cảm xúc này xuất hiện, nó sẽ nằm ở đây.</p>
            </div>
          ) : (
            <div className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3">
              {items.map((e, i) => (
                <Link key={e.id} to="/entry/$date" params={{ date: e.date }} className="rise-in group mb-4 block break-inside-avoid rounded-2xl border border-border/70 bg-card/60 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:bg-card" style={{ animationDelay: `${Math.min(i, 12) * 45}ms`, borderLeft: `3px solid ${selectedEmo.color}` }}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{formatDateVN(e.date)}</p>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: selectedEmo.color, boxShadow: `0 0 10px rgba(${selectedEmo.rgb}, 0.6)` }} />
                  </div>
                  {e.title && <h3 className="mt-2 font-heading text-xl font-light leading-snug text-foreground">{e.title}</h3>}
                  <p className="mt-2 font-entry text-[15px] leading-relaxed text-foreground/75">{makeSnippet(e.plain_text || "", 190)}</p>
                  {e.emotion_reason && e.emotion_source !== "user" && <p className="mt-3 border-t border-border/60 pt-2 text-xs italic text-muted-foreground">“{makeSnippet(e.emotion_reason, 110)}”</p>}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}