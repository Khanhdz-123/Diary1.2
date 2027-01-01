import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Crop, ImagePlus, Share2, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { diaryStore } from "@/lib/diary-store";
import BlockEditor from "@/components/BlockEditor";
import { compressCoverImage } from "@/lib/image-utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EMOTION_ORDER, EMOTIONS } from "@/lib/emotions";
import { blocksToPlainText, createBlock, formatLongDateVN, hasMeaningfulContent, isValidISODate } from "@/lib/entry-utils";
import { cn } from "@/lib/utils";

const COVER_PRESETS = [
  { id: "ember", label: "Hương ember", background: "linear-gradient(135deg, #6E3F2A 0%, #C27847 55%, #E8C79B 100%)" },
  { id: "dusk", label: "Hoàng hôn", background: "linear-gradient(135deg, #3E3442 0%, #9B665F 55%, #D0A36F 100%)" },
  { id: "clay", label: "Đất nung", background: "linear-gradient(135deg, #5A3A2E 0%, #A95F45 55%, #CFA58A 100%)" },
  { id: "olive", label: "Ô liu ấm", background: "linear-gradient(135deg, #45483B 0%, #7A8061 55%, #C4B58A 100%)" },
  { id: "gold", label: "Ánh vàng", background: "linear-gradient(135deg, #6B4A2D 0%, #C09455 55%, #F0D5A2 100%)" },
];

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
  const coverImageRef = useRef("");
  const coverPresetRef = useRef("");
  const coverPositionRef = useRef(50);
  const coverDirtyRef = useRef(false);
  const coverFileRef = useRef(null);
  const coverDragRef = useRef(null);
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
  const [pulse, setPulse] = useState(0);
  const [coverImage, setCoverImage] = useState("");
  const [coverPreset, setCoverPreset] = useState("");
  const [coverPositionY, setCoverPositionY] = useState(50);
  const [editPositionY, setEditPositionY] = useState(50);
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);
  const [positioningCover, setPositioningCover] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareId, setShareId] = useState("");
  const [shareShowEmotion, setShareShowEmotion] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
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
          const nextCoverImage = typeof e.coverImage === "string" ? e.coverImage : "";
          const nextCoverPreset = typeof e.coverPreset === "string" ? e.coverPreset : "";
          const nextCoverPosition = typeof e.coverPositionY === "number"
            ? Math.min(100, Math.max(0, e.coverPositionY))
            : 50;
          setCoverImage(nextCoverImage);
          setCoverPreset(nextCoverPreset);
          setCoverPositionY(nextCoverPosition);
          setEditPositionY(nextCoverPosition);
          coverImageRef.current = nextCoverImage;
          coverPresetRef.current = nextCoverPreset;
          coverPositionRef.current = nextCoverPosition;
          coverDirtyRef.current = false;
          setShareId(typeof e.shareId === "string" ? e.shareId : "");
          setShareShowEmotion(e.shareShowEmotion !== false);
          const hasContent = hasMeaningfulContent(bl, t);
          if (!hasContent) {
            setEmotion(null);
            setEmotionReason("");
            setEmotionSource(null);
          }
        } else {
          entryIdRef.current = null;
          setEntryId(null);
          setTitle(""); titleRef.current = "";
          const bl = [createBlock("paragraph")];
          setBlocks(bl); blocksRef.current = bl;
          setEmotion(null); setEmotionReason(""); setEmotionSource(null);
          setCoverImage("");
          setCoverPreset("");
          setCoverPositionY(50);
          setEditPositionY(50);
          coverImageRef.current = "";
          coverPresetRef.current = "";
          coverPositionRef.current = 50;
          coverDirtyRef.current = false;
          setShareId("");
          setShareShowEmotion(true);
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
    if (!hasMeaningfulContent(b, t) && !coverDirtyRef.current) { setSaveState("idle"); return; }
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
      coverImage: coverImageRef.current,
      coverPreset: coverPresetRef.current,
      coverPositionY: coverPositionRef.current,
      shareId,
      shareShowEmotion,
    };
    try {
      let id = entryIdRef.current;
      if (id) { await diaryStore.entities.Entry.update(id, payload); }
      else { const created = await diaryStore.entities.Entry.create(payload); id = created.id; entryIdRef.current = id; setEntryId(id); }
      if (shareId) {
        const { createOrUpdateSharedEntry } = await import("@/lib/diary-store");
        await createOrUpdateSharedEntry(
          { ...payload, id, shareId },
          { shareId, showEmotion: shareShowEmotion },
        );
      }
      setSaveState("saved"); setPulse((p) => p + 1);
      coverDirtyRef.current = false;
      setLoadError("");
    } catch (error) {
      setSaveState("error");
      setLoadError(error?.message || "Không lưu được trang nhật ký.");
    }
  };
  useEffect(() => {
    const flushCurrentDraft = () => {
      clearTimeout(saveTimer.current);
      if (hasMeaningfulContent(blocksRef.current, titleRef.current) || coverDirtyRef.current) {
        void persist();
        import("@/lib/diary-store").then(({ flushDiaryWrites }) => {
          void flushDiaryWrites();
        }).catch(() => {});
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") flushCurrentDraft();
    };
    window.addEventListener("pagehide", flushCurrentDraft);
    window.addEventListener("beforeunload", flushCurrentDraft);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearTimeout(saveTimer.current);
      window.removeEventListener("pagehide", flushCurrentDraft);
      window.removeEventListener("beforeunload", flushCurrentDraft);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  });
  const scheduleSave = () => { setSaveState("saving"); clearTimeout(saveTimer.current); saveTimer.current = setTimeout(persist, 350); };
  const handleTitle = (v) => { setTitle(v); titleRef.current = v; scheduleSave(); };
  const handleBlocks = (next) => { setBlocks(next); blocksRef.current = next; scheduleSave(); };
  const chooseEmotion = async (key) => {
    const nextEmotion = emotion === key ? null : key;
    setEmotion(nextEmotion);
    setEmotionSource(nextEmotion ? "user" : null);
    setEmotionReason("");
    setLoadError("");
    if (!entryIdRef.current) return;
    try {
      await diaryStore.entities.Entry.update(entryIdRef.current, {
        emotion: nextEmotion,
        emotion_source: nextEmotion ? "user" : null,
        emotion_reason: "",
      });
    } catch (error) {
      setLoadError(error?.message || "Không lưu được cảm xúc đã chọn.");
    }
  };
  const applyCoverChange = (image, preset, position = 50) => {
    const safePosition = Math.min(100, Math.max(0, Number(position) || 50));
    setCoverImage(image);
    setCoverPreset(preset);
    setCoverPositionY(safePosition);
    setEditPositionY(safePosition);
    coverImageRef.current = image;
    coverPresetRef.current = preset;
    coverPositionRef.current = safePosition;
    coverDirtyRef.current = true;
    setCoverMenuOpen(false);
    setPositioningCover(false);
    scheduleSave();
  };
  const handleCoverFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setSaveState("saving");
      const dataUrl = await compressCoverImage(file);
      applyCoverChange(dataUrl, "", 50);
    } catch (error) {
      setSaveState("error");
      setLoadError(error?.message || "Không xử lý được ảnh bìa.");
    } finally {
      event.target.value = "";
    }
  };
  const beginPositioning = () => {
    setEditPositionY(coverPositionY);
    setPositioningCover(true);
    setCoverMenuOpen(false);
  };
  const saveCoverPosition = () => {
    applyCoverChange(coverImageRef.current, coverPresetRef.current, editPositionY);
  };
  const cancelCoverPosition = () => {
    setEditPositionY(coverPositionY);
    setPositioningCover(false);
  };
  const handleCoverPointerDown = (event) => {
    if (!positioningCover || !coverImageRef.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    coverDragRef.current = {
      startY: event.clientY,
      startPosition: editPositionY,
      height: rect.height,
    };
  };
  const handleCoverPointerMove = (event) => {
    if (!positioningCover || !coverDragRef.current) return;
    const drag = coverDragRef.current;
    const next = drag.startPosition - ((event.clientY - drag.startY) / Math.max(drag.height, 1)) * 100;
    setEditPositionY(Math.min(100, Math.max(0, Math.round(next))));
  };
  const handleCoverPointerUp = (event) => {
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    coverDragRef.current = null;
  };
  const buildSharedSnapshot = (existingShareId, showEmotion) => ({
    id: entryIdRef.current,
    date,
    title: titleRef.current,
    blocks: blocksRef.current,
    coverImage: coverImageRef.current,
    coverPreset: coverPresetRef.current,
    coverPositionY: coverPositionRef.current,
    emotion,
    shareId: existingShareId,
  });
  const enableSharing = async () => {
    setShareBusy(true);
    setLoadError("");
    try {
      if (!entryIdRef.current) await persist();
      const snapshot = buildSharedSnapshot("", shareShowEmotion);
      const { createOrUpdateSharedEntry } = await import("@/lib/diary-store");
      const result = await createOrUpdateSharedEntry(snapshot, { showEmotion: shareShowEmotion });
      setShareId(result.shareId);
      setShareShowEmotion(result.showEmotion);
      await diaryStore.entities.Entry.update(entryIdRef.current || `entry-${crypto.randomUUID()}`, {
        date,
        shareId: result.shareId,
        shareShowEmotion: result.showEmotion,
      });
    } catch (error) {
      setLoadError(error?.message || "Không thể tạo liên kết chia sẻ.");
    } finally {
      setShareBusy(false);
    }
  };
  const updateSharing = async () => {
    if (!shareId) return;
    setShareBusy(true);
    setLoadError("");
    try {
      const snapshot = buildSharedSnapshot(shareId, shareShowEmotion);
      const { createOrUpdateSharedEntry } = await import("@/lib/diary-store");
      await createOrUpdateSharedEntry(snapshot, { shareId, showEmotion: shareShowEmotion });
    } catch (error) {
      setLoadError(error?.message || "Không thể cập nhật bản chia sẻ.");
    } finally {
      setShareBusy(false);
    }
  };
  const toggleSharedEmotion = async (checked) => {
    setShareShowEmotion(checked);
    if (!shareId) return;
    try {
      const { updateSharedEmotion } = await import("@/lib/diary-store");
      await updateSharedEmotion(buildSharedSnapshot(shareId, checked), shareId, checked);
    } catch (error) {
      setLoadError(error?.message || "Không thể cập nhật cảm xúc chia sẻ.");
    }
  };
  const stopSharing = async () => {
    if (!shareId) return;
    setShareBusy(true);
    try {
      const { stopSharingEntry } = await import("@/lib/diary-store");
      await stopSharingEntry({ date, shareId });
      setShareId("");
      setShareShowEmotion(true);
      setCopied(false);
    } catch (error) {
      setLoadError(error?.message || "Không thể ngừng chia sẻ.");
    } finally {
      setShareBusy(false);
    }
  };
  const copyShareLink = async () => {
    if (!shareId) return;
    const link = `${window.location.origin}${import.meta.env.BASE_URL}share/${shareId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setLoadError("Không thể sao chép tự động. Hãy sao chép đường dẫn trong ô liên kết.");
    }
  };
  const handleDelete = async () => {
    clearTimeout(saveTimer.current);
    const id = entryIdRef.current; entryIdRef.current = null;
    if (id) {
      try {
        const entry = await diaryStore.entities.Entry.get(id);
        if (entry?.shareId) {
          const { stopSharingEntry } = await import("@/lib/diary-store");
          await stopSharingEntry(entry);
        }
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
  return (
    <div ref={rootRef} className="relative min-h-[calc(100vh-4rem)]">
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
              {saveState === "error" && "Lỗi lưu"}
            </span>
            <button type="button" onClick={() => setShareOpen(true)} className="ember-focus inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 px-3 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground">
              <Share2 className="h-3.5 w-3.5" /> Chia sẻ
            </button>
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
        <div className="relative mx-auto mt-6 w-full overflow-x-clip px-0 sm:px-2 md:px-4">
          {(coverImage || coverPreset) && (
            <div
              aria-hidden="true"
              className="cover-ambient pointer-events-none absolute inset-x-[4%] bottom-[-12px] top-[12px] scale-110 rounded-[2rem] bg-cover bg-center blur-3xl"
              style={
                coverImage
                  ? {
                      backgroundImage: `url("${coverImage}")`,
                      backgroundPosition: `center ${positioningCover ? editPositionY : coverPositionY}%`,
                    }
                  : {
                      background: COVER_PRESETS.find((preset) => preset.id === coverPreset)?.background || COVER_PRESETS[0].background,
                    }
              }
            />
          )}
          <div
            className={cn(
              "group relative mx-auto h-[150px] max-w-5xl overflow-hidden rounded-2xl border border-border/60 sm:h-[220px] md:h-[240px]",
              positioningCover && "cursor-ns-resize",
            )}
            style={
              coverImage
                ? {
                    backgroundImage: `url("${coverImage}")`,
                    backgroundSize: "cover",
                    backgroundPosition: `center ${positioningCover ? editPositionY : coverPositionY}%`,
                  }
                : coverPreset
                  ? {
                      background: COVER_PRESETS.find((preset) => preset.id === coverPreset)?.background || COVER_PRESETS[0].background,
                    }
                  : {
                      background: "linear-gradient(135deg, var(--surface-elevated), var(--surface-card))",
                    }
            }
            onPointerDown={handleCoverPointerDown}
            onPointerMove={handleCoverPointerMove}
            onPointerUp={handleCoverPointerUp}
          >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--page-bg)]/75 via-transparent to-transparent" />
          <input ref={coverFileRef} type="file" accept="image/*" className="hidden" onChange={handleCoverFile} />

          {!coverImage && !coverPreset && (
            <button
              type="button"
              onClick={() => setCoverMenuOpen(true)}
              className="ember-focus absolute left-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-3 py-1.5 text-xs text-muted-foreground opacity-70 backdrop-blur-md transition-opacity hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ImagePlus className="h-3.5 w-3.5" /> Thêm ảnh bìa
            </button>
          )}

          {(coverImage || coverPreset) && !positioningCover && (
            <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/70 p-1 opacity-100 backdrop-blur-md sm:opacity-0 sm:group-hover:opacity-100">
              <button type="button" onClick={() => setCoverMenuOpen((open) => !open)} className="ember-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-foreground">
                <Upload className="h-3.5 w-3.5" /> Đổi ảnh bìa
              </button>
              {coverImage && (
                <button type="button" onClick={beginPositioning} className="ember-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-foreground">
                  <Crop className="h-3.5 w-3.5" /> Căn ảnh bìa
                </button>
              )}
            </div>
          )}

          {coverMenuOpen && (
            <div className="absolute right-3 bottom-14 z-20 w-[min(22rem,calc(100%-1.5rem))] rounded-2xl border border-border/70 bg-card/95 p-3 shadow-2xl backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-medium text-foreground">Ảnh bìa</p>
                <button type="button" aria-label="Đóng" onClick={() => setCoverMenuOpen(false)} className="ember-focus flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <button type="button" onClick={() => coverFileRef.current?.click()} className="ember-focus flex w-full items-center gap-2 rounded-xl border border-border/70 px-3 py-2 text-sm text-foreground hover:border-primary/40">
                <Upload className="h-4 w-4" /> Tải ảnh từ máy
              </button>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.label}
                    aria-label={preset.label}
                    onClick={() => applyCoverChange("", preset.id, 50)}
                    className={cn(
                      "ember-focus aspect-[4/3] rounded-lg border transition-transform hover:-translate-y-0.5",
                      coverPreset === preset.id ? "border-primary" : "border-border/60",
                    )}
                    style={{ background: preset.background }}
                  />
                ))}
              </div>
              {(coverImage || coverPreset) && (
                <button type="button" onClick={() => applyCoverChange("", "", 50)} className="ember-focus mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" /> Xóa ảnh bìa
                </button>
              )}
            </div>
          )}

          {positioningCover && (
            <div className="absolute right-3 bottom-3 z-20 flex items-center gap-2 rounded-full border border-border/70 bg-background/85 p-2 backdrop-blur-xl">
              <input
                type="range"
                min="0"
                max="100"
                value={editPositionY}
                onChange={(event) => setEditPositionY(Number(event.target.value))}
                aria-label="Vị trí ảnh bìa"
                className="w-24 accent-primary"
              />
              <span className="w-8 text-center text-[11px] text-muted-foreground">{editPositionY}%</span>
              <button type="button" onClick={saveCoverPosition} className="ember-focus rounded-full bg-primary px-3 py-1.5 text-xs text-primary-foreground">Lưu</button>
              <button type="button" onClick={cancelCoverPosition} className="ember-focus rounded-full border border-border px-3 py-1.5 text-xs text-foreground">Hủy</button>
            </div>
          )}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <p className="mr-1 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">{formatLongDateVN(date)}</p>
          {EMOTION_ORDER.map((key) => {
            const item = EMOTIONS[key];
            const active = emotion === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => chooseEmotion(key)}
                className={cn(
                  "ember-focus inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  active
                    ? "border-primary/60 bg-primary/10 text-foreground"
                    : "border-border/70 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </button>
            );
          })}
        </div>
        {shareOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
          <div role="dialog" aria-modal="true" aria-label="Chia sẻ trang nhật ký" className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-light text-foreground">Chia sẻ trang nhật ký</h2>
              <button type="button" onClick={() => setShareOpen(false)} className="ember-focus flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-foreground">Bật liên kết chia sẻ</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Bạn bè có thể xem trang này mà không cần đăng nhập.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(shareId)}
                onClick={() => (shareId ? stopSharing() : enableSharing())}
                disabled={shareBusy}
                className={cn("ember-focus relative h-6 w-11 shrink-0 rounded-full transition-colors", shareId ? "bg-primary" : "bg-secondary")}
              >
                <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition-transform", shareId ? "left-6" : "left-1")} />
              </button>
            </div>
            {shareId && (
              <div className="mt-5 space-y-4">
                <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-2.5">
                  <span className="text-sm text-foreground">Hiển thị cảm xúc</span>
                  <input type="checkbox" checked={shareShowEmotion} onChange={(event) => toggleSharedEmotion(event.target.checked)} className="h-4 w-4 accent-primary" />
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/50 p-2">
                  <input readOnly value={`${window.location.origin}${import.meta.env.BASE_URL}share/${shareId}`} className="min-w-0 flex-1 bg-transparent px-1 text-xs text-muted-foreground outline-none" />
                  <button type="button" onClick={copyShareLink} className="ember-focus inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs text-foreground">
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Đã sao chép" : "Sao chép"}
                  </button>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={updateSharing} disabled={shareBusy} className="ember-focus rounded-full border border-primary/50 px-4 py-2 text-xs text-foreground">Cập nhật bản chia sẻ</button>
                  <button type="button" onClick={stopSharing} disabled={shareBusy} className="ember-focus rounded-full border border-destructive/40 px-4 py-2 text-xs text-destructive">Ngừng chia sẻ</button>
                </div>
              </div>
            )}
          </div>
          </div>
        )}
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