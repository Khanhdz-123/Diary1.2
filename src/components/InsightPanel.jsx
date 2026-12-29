import { EMOTION_ORDER, EMOTIONS, getEmotion } from "@/lib/emotions";
import { cn } from "@/lib/utils";
export default function InsightPanel({ emotion, reason, source, onChoose }) {
  const emo = emotion ? getEmotion(emotion) : null;
  return (
    <div className="slide-in-right mt-3 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card/95 p-5 shadow-2xl shadow-black/50 backdrop-blur-xl">
      <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
        {source === "user" ? "Cảm xúc bạn chọn" : "Cảm xúc hiện tại"}
      </p>
      {emo ? (
        <>
          <div className="mt-3 flex items-center gap-3">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: emo.color, boxShadow: `0 0 14px rgba(${emo.rgb}, 0.7)` }} />
            <p className="font-heading text-2xl font-light" style={{ color: emo.color }}>{emo.label}</p>
          </div>
          {reason && <p className="mt-4 font-entry text-[15px] italic leading-relaxed text-foreground/80">"{reason}"</p>}
        </>
      ) : (
        <p className="mt-3 font-entry text-[15px] leading-relaxed text-foreground/75">
          Chọn một cảm xúc bên dưới cho trang nhật ký này.
        </p>
      )}
      <div className="mt-4">
        <p className="mb-2 text-[11px] text-muted-foreground">{emo ? "Đổi cảm xúc:" : "Chọn cảm xúc:"}</p>
        <div className="flex flex-wrap gap-1.5">
          {EMOTION_ORDER.map((key) => {
            const item = EMOTIONS[key];
            const active = key === emotion;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChoose(key)}
                className={cn("ember-focus inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all", active ? "text-foreground" : "border-border text-muted-foreground hover:text-foreground")}
                style={active ? { borderColor: `rgba(${item.rgb}, 0.7)`, backgroundColor: `rgba(${item.rgb}, 0.18)` } : undefined}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}