import { useEffect, useRef } from "react";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { BLOCK_TYPES, createBlock } from "@/lib/entry-utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
function AutoTextarea({ value, onChange, className, placeholder, onKeyDown, inputRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={(node) => {
        ref.current = node;
        if (inputRef) inputRef.current = node;
      }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      rows={1}
      className={cn(
        "w-full resize-none overflow-hidden bg-transparent placeholder:text-muted-foreground/40 focus:outline-none",
        className,
      )}
    />
  );
}
function BlockRow({ block, onChange, onTypeChange, onRemove, onKeyDown, setInputRef }) {
  const textProps = {
    value: block.text || "",
    onChange: (text) => onChange({ text }),
    onKeyDown: (e) => onKeyDown(e, block),
    inputRef: (node) => setInputRef(block.id, node),
  };
  return (
    <div className="group relative -mx-3 flex items-start gap-1 rounded-lg px-3 py-1.5 transition-colors focus-within:bg-foreground/[0.025]">
      <div className="mt-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Đổi loại khối"
              className="ember-focus flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground/60 hover:bg-secondary hover:text-foreground"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {BLOCK_TYPES.map((t) => (
              <DropdownMenuItem
                key={t.type}
                onClick={() => onTypeChange(t.type)}
                className="flex items-center justify-between gap-3"
              >
                <span className={cn(block.type === t.type && "text-primary")}>{t.label}</span>
                <span className="text-[10px] text-muted-foreground">{t.hint}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="min-w-0 flex-1">
        {block.type === "paragraph" && (
          <AutoTextarea {...textProps} placeholder="Viết điều đang nằm trong lòng bạn…" className="font-entry text-foreground" />
        )}
        {block.type === "heading" && (
          <AutoTextarea {...textProps} placeholder="Một dòng tiêu đề" className={cn("font-heading font-light leading-snug tracking-tight text-foreground", block.level === 1 ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl")} />
        )}
        {block.type === "todo" && (
          <div className="flex items-start gap-3">
            <button
              type="button"
              aria-label={block.checked ? "Bỏ đánh dấu" : "Đánh dấu xong"}
              onClick={() => onChange({ checked: !block.checked })}
              className={cn(
                "ember-focus mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                block.checked ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/60",
              )}
            >
              {block.checked && <Check className="h-3.5 w-3.5" />}
            </button>
            <AutoTextarea {...textProps} placeholder="Một việc cần làm" className={cn("font-entry text-foreground", block.checked && "text-muted-foreground line-through")} />
          </div>
        )}
        {block.type === "callout" && (
          <div className="rounded-r-xl border-l-2 border-primary bg-primary/[0.07] py-2 pl-4 pr-3">
            <AutoTextarea {...textProps} placeholder="Một điều bạn muốn nhớ" className="font-entry text-foreground" />
          </div>
        )}
        {block.type === "quote" && (
          <div className="border-l border-border pl-4">
            <AutoTextarea {...textProps} placeholder="Một câu nói, một lời nhắc…" className="font-entry text-xl italic text-foreground/85" />
          </div>
        )}
        {block.type === "code" && (
          <AutoTextarea {...textProps} placeholder="// đoạn mã" className="rounded-lg border border-border bg-card p-4 font-mono text-sm text-foreground/90" />
        )}
        {block.type === "divider" && <hr className="my-3 border-border" />}
      </div>
      <button
        type="button"
        aria-label="Xóa khối"
        onClick={() => onRemove(block.id)}
        className="ember-focus mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground/50 opacity-0 transition-opacity hover:bg-secondary hover:text-destructive group-hover:opacity-100 group-focus-within:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
export default function BlockEditor({ blocks, onChange }) {
  const listRef = useRef(null);
  const inputsRef = useRef(new Map());
  const focusIdRef = useRef(null);
  useEffect(() => {
    const id = focusIdRef.current;
    if (!id) return;
    const el = inputsRef.current.get(id);
    if (el) {
      el.focus();
      const len = el.value?.length || 0;
      try { el.setSelectionRange(len, len); } catch {}
    }
    focusIdRef.current = null;
  });
  const update = (id, patch) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const remove = (id) => {
    const idx = blocks.findIndex((b) => b.id === id);
    const next = blocks.filter((b) => b.id !== id);
    if (!next.length) { onChange([createBlock("paragraph")]); return; }
    onChange(next);
    focusIdRef.current = next[Math.max(0, idx - 1)]?.id || null;
  };
  const insertAfter = (id, block) => {
    const idx = blocks.findIndex((b) => b.id === id);
    const next = [...blocks];
    next.splice(idx + 1, 0, block);
    onChange(next);
    focusIdRef.current = block.id;
  };
  const append = (type) => {
    const block = createBlock(type);
    onChange([...blocks, block]);
    focusIdRef.current = block.id;
  };
  const handleKeyDown = (e, block) => {
    const text = block.text || "";
    if (e.key === " " && !e.shiftKey && !e.nativeEvent?.isComposing) {
      const shortcuts = {
        "#": { type: "heading", level: 1 },
        "##": { type: "heading", level: 2 },
        "[]": { type: "todo", checked: false },
        "[ ]": { type: "todo", checked: false },
        "- [ ]": { type: "todo", checked: false },
        ">": { type: "quote" },
        "!": { type: "callout" },
      };
      const shortcut = shortcuts[text];
      if (shortcut) {
        e.preventDefault();
        update(block.id, { ...shortcut, text: "" });
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey && text.trim() === "---" && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      const index = blocks.findIndex((item) => item.id === block.id);
      const paragraph = createBlock("paragraph");
      const next = [...blocks];
      next[index] = { ...block, type: "divider", text: "" };
      next.splice(index + 1, 0, paragraph);
      onChange(next);
      focusIdRef.current = paragraph.id;
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && block.type !== "code" && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      insertAfter(block.id, createBlock(block.type === "todo" ? "todo" : "paragraph"));
      return;
    }
    if (e.key === "Backspace" && !block.text && blocks.length > 1) { e.preventDefault(); remove(block.id); return; }
    if (e.key === "Backspace" && !block.text && blocks.length === 1 && block.type !== "paragraph") { e.preventDefault(); update(block.id, { type: "paragraph", checked: undefined }); return; }
    if (e.key === "ArrowUp" && !block.text) {
      const idx = blocks.findIndex((b) => b.id === block.id);
      if (idx > 0) { e.preventDefault(); focusIdRef.current = blocks[idx - 1].id; }
    }
  };
  const setInputRef = (id, node) => { if (node) inputsRef.current.set(id, node); else inputsRef.current.delete(id); };
  return (
    <div ref={listRef}>
      <div className="space-y-1">
        {blocks.map((block) => (
          <BlockRow
            key={block.id}
            block={block}
            onChange={(patch) => update(block.id, patch)}
            onTypeChange={(type) => {
              const patch = { type };
              if (type === "todo" && typeof block.checked !== "boolean") patch.checked = false;
              update(block.id, patch);
            }}
            onRemove={remove}
            onKeyDown={handleKeyDown}
            setInputRef={setInputRef}
          />
        ))}
      </div>
      <div className="mt-6 flex items-center gap-1.5 overflow-x-auto border-t border-border/60 pt-4 pb-1">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
          <Plus className="h-3 w-3" /> Thêm khối
        </span>
        {BLOCK_TYPES.map((t) => (
          <button key={t.type} type="button" onClick={() => append(t.type)} className="ember-focus rounded-full border border-border/70 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}