import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Search as SearchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getEmotion } from "@/lib/emotions";
import { formatDateVN } from "@/lib/entry-utils";
import { searchDiaryEntries } from "@/lib/diary-store";
export const Route = createFileRoute("/_authed/search")({
  validateSearch: (search) => ({ q: typeof search?.q === "string" && search.q ? search.q : undefined }),
  head: () => ({ meta: [{ title: "Tìm kiếm · Nhật Ký" }] }),
  component: SearchPage,
});
function SearchPage() {
  const { q: urlQuery } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [text, setText] = useState(urlQuery || "");
  const [results, setResults] = useState(null);
  const [searchedFor, setSearchedFor] = useState("");
  const [searching, setSearching] = useState(false);
  const timer = useRef(null);
  const seq = useRef(0);
  useEffect(() => { setText(urlQuery || ""); }, [urlQuery]);
  useEffect(() => {
    clearTimeout(timer.current);
    const term = text.trim();
    if (!term) { setResults(null); setSearchedFor(""); setSearching(false); return undefined; }
    setSearching(true);
    timer.current = setTimeout(async () => {
      const mine = ++seq.current;
      try {
        const items = await searchDiaryEntries(term);
        if (mine !== seq.current) return;
        setResults(items); setSearchedFor(term);
        navigate({ search: { q: term }, replace: true });
      } catch {
        if (mine === seq.current) { setResults([]); setSearchedFor(term); }
      } finally { if (mine === seq.current) setSearching(false); }
    }, 380);
    return () => clearTimeout(timer.current);
  }, [text]);
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10 md:px-8 md:py-16">
      <p className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground">Tìm trong nhật ký</p>
      <h1 className="mt-3 font-heading text-4xl font-light leading-tight tracking-tight md:text-5xl">Nhớ một chữ, tìm lại một ngày.</h1>
      <div className="relative mt-8">
        <SearchIcon className="pointer-events-none absolute left-1 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground/60" />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Một cái tên, một nơi chốn, một điều còn vương…" aria-label="Tìm kiếm nhật ký" autoFocus className="w-full border-b border-border bg-transparent pb-3 pl-9 font-heading text-2xl font-light text-foreground placeholder:text-muted-foreground/40 focus:border-primary focus:outline-none md:text-3xl" />
        {searching && <Loader2 className="absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {!text.trim() && <p className="mt-8 text-sm leading-relaxed text-muted-foreground">Gõ bất cứ điều gì bạn còn nhớ. Kết quả sẽ dẫn thẳng tới trang nhật ký chứa đoạn khớp.</p>}
      {text.trim() && results && results.length === 0 && !searching && (
        <div className="mt-10 rounded-2xl border border-border/70 bg-card/40 px-6 py-10 text-center">
          <p className="font-heading text-xl font-light text-foreground/80">Không có trang nào nhắc đến “{searchedFor}”</p>
          <p className="mt-2 text-sm text-muted-foreground">Thử một từ ngắn hơn, hoặc một từ khác gần nghĩa.</p>
        </div>
      )}
      {results && results.length > 0 && (
        <div className="mt-8">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{results.length} trang nhắc đến “{searchedFor}”</p>
          <div className="mt-4 space-y-3">
            {results.map((r, i) => {
              const emo = r.emotion ? getEmotion(r.emotion) : null;
              return (
                <Link key={r.id} to="/entry/$date" params={{ date: r.date }} className="rise-in group block rounded-2xl border border-border/70 bg-card/60 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{formatDateVN(r.date)}</span>
                    {emo && <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: emo.color }}><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: emo.color }} />{emo.label}</span>}
                  </div>
                  {r.title && <h3 className="mt-1.5 font-heading text-xl font-light text-foreground">{r.title}</h3>}
                  <p className="mt-2 font-entry text-[15px] leading-relaxed text-foreground/75">
                    {r.parts.before}
                    {r.parts.hit && <mark className="rounded bg-primary/30 px-0.5 text-foreground">{r.parts.hit}</mark>}
                    {r.parts.after}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}