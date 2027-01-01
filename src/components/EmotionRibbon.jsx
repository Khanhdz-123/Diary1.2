import { useMemo } from "react";
import { getEmotion } from "@/lib/emotions";
import { pad, todayISO } from "@/lib/entry-utils";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function EmotionRibbon({
  year,
  emotionByDate = {},
  titleByDate = {},
  onSelect,
  today = todayISO(),
}) {
  const months = useMemo(() => {
    const out = [];
    for (let m = 0; m < 12; m++) {
      const days = new Date(year, m + 1, 0).getDate();
      const dates = [];
      const firstWeekday = (new Date(year, m, 1).getDay() + 6) % 7;
      for (let d = 1; d <= days; d++) dates.push(`${year}-${pad(m + 1)}-${pad(d)}`);
      out.push({ month: m, label: `Tháng ${m + 1}`, dates, firstWeekday });
    }
    return out;
  }, [year]);

  return (
    <div
      className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:px-6 md:grid-cols-3 md:px-8 lg:grid-cols-4 lg:px-12"
      aria-label={`Lịch cảm xúc năm ${year}`}
    >
      {months.map((month) => (
        <section
          key={month.month}
          className="min-w-0 rounded-2xl border border-border/60 bg-card/35 p-3"
          aria-label={month.label}
        >
          <h3 className="mb-2 text-sm font-medium text-foreground">{month.label}</h3>
          <div className="grid grid-cols-7 gap-1" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="text-center text-[9px] font-medium text-muted-foreground">
                {weekday}
              </span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: month.firstWeekday }, (_, index) => (
              <span key={`blank-${index}`} aria-hidden="true" />
            ))}
            {month.dates.map((date) => {
              const emotionKey = emotionByDate[date];
              const emo = emotionKey ? getEmotion(emotionKey) : null;
              const title = titleByDate[date] || "";
              const isToday = date === today;
              const isFuture = date > today;
              const day = Number(date.slice(-2));
              const tooltip = `${day}/${month.month + 1}/${year}${emo ? ` · ${emo.label}` : ""}${title ? ` · ${title}` : ""}`;

              return (
                <button
                  key={date}
                  type="button"
                  disabled={isFuture}
                  onClick={() => onSelect?.(date)}
                  title={tooltip}
                  aria-label={tooltip}
                  className={cn(
                    "ember-focus flex aspect-square min-h-7 items-center justify-center rounded-md border text-[11px] transition-colors",
                    isFuture
                      ? "cursor-default border-transparent text-muted-foreground/30"
                      : "border-border/50 text-foreground hover:border-primary/60",
                    isToday && "ring-1 ring-primary ring-offset-1 ring-offset-background",
                  )}
                  style={emo
                    ? {
                        backgroundColor: `rgba(${emo.rgb}, 0.28)`,
                        color: emo.color,
                        borderColor: `rgba(${emo.rgb}, 0.55)`,
                      }
                    : undefined}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}