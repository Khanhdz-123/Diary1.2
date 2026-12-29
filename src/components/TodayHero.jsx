import { Link } from "@tanstack/react-router";
import { ArrowRight, PenLine } from "lucide-react";
import { getEmotion } from "@/lib/emotions";
import { formatLongDateVN, makeSnippet } from "@/lib/entry-utils";

export default function TodayHero({ today, entry }) {
  const emotion = entry?.emotion ? getEmotion(entry.emotion) : null;
  const hasEntry = Boolean(entry);
  const snippet = entry ? makeSnippet(entry.plain_text || "", 170) : "";

  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-7 md:p-10">
      <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{formatLongDateVN(today)}</p>
      <h1 className="mt-4 max-w-2xl font-heading text-4xl font-light leading-tight tracking-tight md:text-5xl">
        {hasEntry ? "Trang hôm nay của bạn" : "Hôm nay, điều gì đang nặng lòng?"}
      </h1>
      <p className="mt-4 max-w-xl font-entry text-base leading-relaxed text-muted-foreground">
        {hasEntry && snippet
          ? snippet
          : "Viết ra những điều còn nặng lòng. Cuốn nhật ký sẽ tự đọc cảm xúc trong chữ của bạn và tô màu cho ngày hôm nay."}
      </p>
      {emotion && (
        <span
          className="mt-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm"
          style={{
            borderColor: `rgba(${emotion.rgb}, 0.4)`,
            backgroundColor: `rgba(${emotion.rgb}, 0.12)`,
            color: emotion.color,
          }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: emotion.color, boxShadow: `0 0 10px ${emotion.color}` }}
          />
          {emotion.label}
        </span>
      )}
      <div className="mt-7">
        <Link
          to="/entry/$date"
          params={{ date: today }}
          className="ember-focus group inline-flex items-center gap-2.5 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
        >
          {hasEntry ? <ArrowRight className="h-4 w-4" /> : <PenLine className="h-4 w-4" />}
          {hasEntry ? "Mở trang hôm nay" : "Viết cho hôm nay"}
        </Link>
      </div>
    </section>
  );
}
