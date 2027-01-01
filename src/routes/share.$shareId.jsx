import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db, firebaseConfigured } from "@/lib/firebase";
import { getEmotion } from "@/lib/emotions";
import { formatLongDateVN } from "@/lib/entry-utils";

const COVER_PRESETS = {
  ember: "linear-gradient(135deg, #6E3F2A 0%, #C27847 55%, #E8C79B 100%)",
  dusk: "linear-gradient(135deg, #3E3442 0%, #9B665F 55%, #D0A36F 100%)",
  clay: "linear-gradient(135deg, #5A3A2E 0%, #A95F45 55%, #CFA58A 100%)",
  olive: "linear-gradient(135deg, #45483B 0%, #7A8061 55%, #C4B58A 100%)",
  gold: "linear-gradient(135deg, #6B4A2D 0%, #C09455 55%, #F0D5A2 100%)",
};

export const Route = createFileRoute("/share/$shareId")({
  head: () => ({ meta: [{ title: "Trang nhật ký được chia sẻ" }] }),
  component: SharedEntryPage,
});

function SharedEntryPage() {
  const { shareId } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!firebaseConfigured || !db) throw new Error("missing-config");
        const snapshot = await getDoc(doc(db, "sharedEntries", shareId));
        if (!alive) return;
        setEntry(snapshot.exists() ? snapshot.data() : null);
      } catch {
        if (alive) setError("Không thể mở trang chia sẻ.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [shareId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />
        <div className="mt-6 h-8 w-2/3 animate-pulse rounded-lg bg-secondary/60" />
      </main>
    );
  }

  if (error || !entry) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-heading text-3xl font-light text-foreground">Liên kết này không còn hoạt động</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Liên kết chia sẻ này không tồn tại hoặc đã bị tác giả tắt.
        </p>
        <Link to="/" className="ember-focus mt-6 inline-flex rounded-full border border-primary/40 px-5 py-2.5 text-sm text-foreground">
          Về Nhật Ký
        </Link>
      </main>
    );
  }

  const emotion = entry.showEmotion !== false && entry.emotion ? getEmotion(entry.emotion) : null;
  const position = typeof entry.coverPositionY === "number" ? entry.coverPositionY : 50;
  const coverStyle = entry.coverImage
    ? {
        backgroundImage: `url("${entry.coverImage}")`,
        backgroundSize: "cover",
        backgroundPosition: `center ${position}%`,
      }
    : entry.coverPreset
      ? { background: COVER_PRESETS[entry.coverPreset] || COVER_PRESETS.ember }
      : undefined;
  const ownerName = entry.ownerName || "Người chia sẻ";

  return (
    <main className="min-h-[100dvh] overflow-x-clip pb-16">
      {coverStyle && (
        <div className="relative mx-auto max-w-5xl px-0 sm:px-4">
          <div
            aria-hidden="true"
            className="cover-ambient pointer-events-none absolute inset-x-[4%] bottom-[-12px] top-[12px] scale-110 rounded-[2rem] bg-cover bg-center blur-3xl"
            style={coverStyle}
          />
          <div
            className="relative h-[150px] overflow-hidden rounded-b-2xl border border-t-0 border-border/60 sm:h-[220px] sm:rounded-2xl md:h-[240px]"
            style={coverStyle}
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--page-bg)]/75 via-transparent to-transparent" />
          </div>
        </div>
      )}
      <article className="mx-auto w-full max-w-3xl px-5 pt-8 sm:px-8 sm:pt-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {entry.ownerAvatar ? (
              <img src={entry.ownerAvatar} alt="" className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-medium text-primary">
                {ownerName.charAt(0).toLocaleUpperCase()}
              </span>
            )}
            <span className="text-xs text-muted-foreground">{ownerName}</span>
          </div>
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">Nhật Ký</Link>
        </div>

        <p className="mt-8 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          {entry.date ? formatLongDateVN(entry.date) : ""}
        </p>
        {entry.title && (
          <h1 className="mt-3 font-heading text-4xl font-light leading-tight text-foreground md:text-5xl">{entry.title}</h1>
        )}
        {emotion && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border/70 px-3 py-1.5 text-xs">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: emotion.color }} />
            <span className="text-muted-foreground">{emotion.label}</span>
          </div>
        )}

        <div className="mt-8 space-y-3">
          {(Array.isArray(entry.blocks) ? entry.blocks : []).map((block) => {
            if (block.type === "divider") return <hr key={block.id} className="my-5 border-border" />;
            if (block.type === "todo") {
              return (
                <div key={block.id} className="flex items-start gap-3">
                  <input type="checkbox" checked={Boolean(block.checked)} disabled className="mt-1.5 h-4 w-4 accent-primary" />
                  <p className={block.checked ? "font-entry text-foreground/60 line-through" : "font-entry text-foreground"}>{block.text || ""}</p>
                </div>
              );
            }
            if (block.type === "heading") {
              return <h2 key={block.id} className={block.level === 1 ? "font-heading text-3xl font-light text-foreground" : "font-heading text-2xl font-light text-foreground"}>{block.text || ""}</h2>;
            }
            if (block.type === "callout") {
              return <div key={block.id} className="rounded-r-xl border-l-2 border-primary bg-primary/[0.07] px-4 py-3 font-entry text-foreground">{block.text || ""}</div>;
            }
            if (block.type === "quote") {
              return <blockquote key={block.id} className="border-l border-border pl-4 font-entry text-xl italic text-foreground/85">{block.text || ""}</blockquote>;
            }
            if (block.type === "code") {
              return <pre key={block.id} className="overflow-x-auto rounded-xl border border-border bg-card p-4 text-sm text-foreground/90"><code>{block.text || ""}</code></pre>;
            }
            return <p key={block.id} className="font-entry leading-relaxed text-foreground">{block.text || ""}</p>;
          })}
        </div>
      </article>
    </main>
  );
}
