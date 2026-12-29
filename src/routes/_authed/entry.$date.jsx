import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { diaryStore } from "@/lib/diary-store";
import BlockEditor from "@/components/BlockEditor";
import InsightPanel from "@/components/InsightPanel";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { getEmotion } from "@/lib/emotions";
import { blocksToPlainText, createBlock, formatLongDateVN, hasMeaningfulContent, isValidISODate } from "@/lib/entry-utils";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/_authed/entry/$date")({
  head: () => ({ meta: [{ title: "Trang viết · Nhật Ký" }] }),
  component: EntryPage,
});
function EntryPage() {
  const { date } = Route.useParams();
  const navigate = useNavigate();
  const valid = isValidISODate(date);
  const rootRef = useRef(null);
  const entryIdRef = useRef(null);
  const titleRef = useRef("");
  const blocksRef = useRef([]);
  const saveTimer = useRef(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [entryId, setEntryId] = useState(null);
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState([]);
  const [emotion, setEmotion] = useState(null);
  const [emotionReason, setEmotionReason] = useState("");
  const [emotionSource, setEmotionSource] = useState(null);
  const [saveState, setSaveState] = useState("idle");
  const [panelOpen, setPanelOpen] = useState(false);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (!valid) { setLoading(false); return undefined; }
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const page = await diaryStore.entities.Entry.filter({ date }, { limit: 1 });
        const e = page?.items?.[0] || null;
        if (!alive) return;
        if (e) {
          entryIdRef.current = e.id;
          setEntryId(e.id);
          const t = e.title || "";
          setTitle(t); titleRef.current = t;
          const bl = Array.isArray(e.blocks) && e.blocks.length ? e.blocks : [createBlock("paragraph")];
          setBlocks(bl); blocksRef.current = bl;
          setEmotion(e.emotion || null);
          setEmotionReason(e.emotion_reason || "");
          setEmotionSource(e.emotion_source || (e.emotion ? "ai" : null));
        } else {
          entryIdRef.current = null;
          setEntryId(null);
          setTitle(""); titleRef.current = "";
          const bl = [createBlock("paragraph")];
          setBlocks(bl); blocksRef.current = bl;
          setEmotion(null); setEmotionReason(""); setEmotionSource(null);
        }
      } catch (error) {
        if (alive) setLoadError(error?.message || "Không tải được trang nhật ký.");
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; clearTimeout(saveTimer.current); };
  }, [date, valid]);
  useEffect(() => {
    if (!pulse || !rootRef.current) return;
    const el = rootRef.current;
    el.classList.remove("save-breathe");
    void el.offsetWidth;
    el.classList.add("save-breathe");
  }, [pulse]);
  const persist = async () => {
    const t = titleRef.current;
    const b = blocksRef.current;
    if (!hasMeaningfulContent(b, t)) { setSaveState("idle"); return; }
    setSaveState("saving");
    const plain = [t.trim(), blocksToPlainText(b)].filter(Boolean).join("\n\n");
    const payload = {
      date,
      title: t.trim(),
      blocks: b,
      plain_text: plain,
      emotion,
      emotion_source: emotionSource,
      emotion_reason: emotionReason,
    };
    try {
      let id = entryIdRef.current;
      if (id) { await diaryStore.entities.Entry.update(id, payload); }
      else { const created = await diaryStore.entities.Entry.create(payload); id = created.id; entryIdRef.current = id; setEntryId(id); }
      setSaveState("saved"); setPulse((p) => p + 1);
      setLoadError("");
    } catch (error) {
      setSaveState("error");
      setLoadError(error?.message || "Không lưu được trang nhật ký.");
    }
  };
  const scheduleSave = () => { setSaveState("saving"); clearTimeout(saveTimer.current); saveTimer.current = setTimeout(persist, 800); };
  const handleTitle = (v) => { setTitle(v); titleRef.current = v; scheduleSave(); };
  const handleBlocks = (next) => { setBlocks(next); blocksRef.current = next; scheduleSave(); };
  const chooseEmotion = async (key) => {
    setEmotion(key);
    setEmotionSource("user");
    setEmotionReason("");
    setPanelOpen(false);
    setLoadError("");
    if (!entryIdRef.current) return;
    try {
      await diaryStore.entities.Entry.update(entryIdRef.current, {
        emotion: key,
        emotion_source: "user",
        emotion_reason: "",
      });
    } catch (error) {
      setLoadError(error?.message || "Không lưu được cảm xúc đã chọn.");
    }
  };
  const handleDelete = async () => {
    clearTimeout(saveTimer.current);
    const id = entryIdRef.current; entryIdRef.current = null;
    if (id) {
      try {
        await diaryStore.entities.Entry.delete(id);
      } catch (error) {
        entryIdRef.current = id;
        setLoadError(error?.message || "Không xóa được trang nhật ký.");
        return;
      }
    }
    navigate({ to: "/" });
  };
  if (!valid) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-heading text-3xl font-light">Ngày này không có trong lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">Đường dẫn không đúng định dạng ngày. Hãy quay lại dải cảm xúc và chọn một ngày.</p>
        <Link to="/" className="ember-focus mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> Về trang chủ
        </Link>
      </div>
    );
  }
  const emo = emotion ? getEmotion(emotion) : null;
  return (
    <div ref={rootRef} className="relative min-h-[calc(100vh-4rem)]">
      <div className="fixed right-4 top-20 z-30 flex flex-col items-end md:right-8 md:top-24">
        <button type="button" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen} className={cn("ember-focus flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs backdrop-blur-xl transition-all duration-300", panelOpen ? "bg-card" : "bg-card/70 hover:bg-card")} style={{ borderColor: emo ? `rgba(${emo.rgb}, 0.55)` : "hsl(var(--border))" }}>
          <span className={cn("h-2.5 w-2.5 rounded-full", !emo && "pulse-dot")} style={{ backgroundColor: emo ? emo.color : "#C27847", boxShadow: emo ? `0 0 12px rgba(${emo.rgb}, 0.8)` : "0 0 10px rgba(194,120,71,0.6)" }} />
          <span className="hidden text-foreground sm:inline">{emo ? `Cảm xúc: ${emo.label}` : "Cảm xúc"}</span>
        </button>
        {panelOpen && <InsightPanel emotion={emotion} reason={emotionReason} source={emotionSource} onChoose={chooseEmotion} />}
      </div>
      <div className="mx-auto w-full max-w-3xl px-6 pb-28 pt-8 md:px-8 md:pt-14">
        {loadError && <p role="alert" className="mb-5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">{loadError}</p>}
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="ember-focus inline-flex items-center gap-2 rounded-full text-xs uppercase tracking-[0.22em] text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Năm {date.slice(0, 4)}
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground/80">
              {saveState === "saving" && "Đang lưu…"}
              {saveState === "saved" && "Đã lưu"}
              {saveState === "error" && "Chưa lưu được"}
            </span>
            {entryId && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button type="button" aria-label="Xóa trang này" className="ember-focus flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-secondary hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="font-heading text-2xl font-light">Xóa trang này?</AlertDialogTitle>
                    <AlertDialogDescription>Toàn bộ chữ của ngày {formatLongDateVN(date)} sẽ bị xóa và không thể lấy lại.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-full">Giữ lại</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90">Xóa trang</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
        <p className="mt-10 text-[11px] uppercase tracking-[0.32em] text-muted-foreground">{formatLongDateVN(date)}</p>
        {loading ? (
          <div className="mt-6 space-y-4">
            <div className="h-10 w-2/3 animate-pulse rounded-lg bg-secondary/70" />
            <div className="h-5 w-full animate-pulse rounded bg-secondary/50" />
            <div className="h-5 w-11/12 animate-pulse rounded bg-secondary/50" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-secondary/50" />
          </div>
        ) : (
          <div className="rise-in mt-3">
            <input value={title} onChange={(e) => handleTitle(e.target.value)} placeholder="Tiêu đề (không bắt buộc)" aria-label="Tiêu đề trang" className="w-full bg-transparent font-heading text-3xl font-light tracking-tight text-foreground placeholder:text-muted-foreground/35 focus:outline-none md:text-4xl" />
            <div className="mt-6"><BlockEditor blocks={blocks} onChange={handleBlocks} /></div>
          </div>
        )}
      </div>
    </div>
  );
}