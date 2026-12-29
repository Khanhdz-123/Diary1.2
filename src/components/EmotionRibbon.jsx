import { useEffect, useMemo, useRef, useState } from "react";
import { getEmotion } from "@/lib/emotions";
import { MONTHS_VN, pad, todayISO } from "@/lib/entry-utils";
import { cn } from "@/lib/utils";
const CELL = 9;
const BAR_W = 6;
export default function EmotionRibbon({ year, emotionByDate = {}, onSelect, today = todayISO() }) {
  const scrollRef = useRef(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const didCenter = useRef(false);
  const months = useMemo(() => {
    const out = [];
    for (let m = 0; m < 12; m++) {
      const days = new Date(year, m + 1, 0).getDate();
      const dates = [];
      for (let d = 1; d <= days; d++) dates.push(`${year}-${pad(m + 1)}-${pad(d)}`);
      out.push({ month: m, label: MONTHS_VN[m], dates });
    }
    return out;
  }, [year]);
  useEffect(() => {
    if (didCenter.current || !scrollRef.current) return;
    didCenter.current = true;
    const el = scrollRef.current.querySelector('[data-today="true"]') || scrollRef.current.querySelector("[data-filled='true']");
    if (el && scrollRef.current.scrollTo) {
      const left = el.offsetLeft - scrollRef.current.clientWidth * 0.62;
      scrollRef.current.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }
  }, [emotionByDate]);
  return (
    <div className="relative w-full">
      <div ref={scrollRef} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)} className="no-scrollbar w-full overflow-x-auto overscroll-x-contain pb-6" aria-label={`Dải cảm xúc năm ${year}`}>
        <div className="flex min-w-max items-end px-6 md:px-12">
          {months.map((m) => (
            <div key={m.month} className="relative shrink-0" style={{ width: m.dates.length * CELL }}>
              <div aria-hidden="true" className="pointer-events-none select-none whitespace-nowrap pb-3 font-heading text-3xl font-light italic text-foreground/[0.13] md:text-5xl" style={{ transform: `translateX(${Math.min(scrollLeft * 0.07, 140)}px)`, willChange: "transform" }}>
                {m.label}
              </div>
              <div className="flex h-[128px] items-end gap-[3px] md:h-[188px]">
                {m.dates.map((date) => {
                  const emo = emotionByDate[date] ? getEmotion(emotionByDate[date]) : null;
                  const isToday = date === today;
                  const isFuture = date > today;
                  return (
                    <button
                      key={date}
                      type="button"
                      data-today={isToday ? "true" : undefined}
                      data-filled={emo ? "true" : undefined}
                      disabled={isFuture}
                      onClick={() => onSelect?.(date)}
                      aria-label={`${date}${emo ? ` · ${emo.label}` : ""}`}
                      title={`${date}${emo ? ` · ${emo.label}` : ""}`}
                      className={cn("ember-focus group relative shrink-0 rounded-full transition-all duration-300 ease-out hover:z-10 hover:scale-y-[1.05] hover:brightness-125 focus-visible:z-10", isToday && "today-pulse z-10", isFuture && "cursor-default opacity-30")}
                      style={{
                        width: isToday ? BAR_W + 2 : BAR_W,
                        height: emo ? "100%" : isToday ? "100%" : "34%",
                        backgroundColor: emo ? emo.color : isToday ? "#C27847" : "hsl(26 8% 18%)",
                        boxShadow: emo ? `0 0 0 0 rgba(${emo.rgb}, 0)` : undefined,
                        ["--leak"]: emo ? `rgba(${emo.rgb}, 0.55)` : "rgba(194,120,71,0.45)",
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 22px 4px var(--leak)`; }}
                      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = ""; }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-10 bg-gradient-to-r from-background to-transparent md:block" />
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-10 bg-gradient-to-l from-background to-transparent md:block" />
    </div>
  );
}