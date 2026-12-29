export const pad = (n) => String(n).padStart(2, "0");

export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayISO = () => toISODate(new Date());

export const parseISODate = (iso) => {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const isValidISODate = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""));

export const WEEKDAYS_VN = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];

export const MONTHS_VN = [
  "Tháng Một",
  "Tháng Hai",
  "Tháng Ba",
  "Tháng Tư",
  "Tháng Năm",
  "Tháng Sáu",
  "Tháng Bảy",
  "Tháng Tám",
  "Tháng Chín",
  "Tháng Mười",
  "Tháng Mười Một",
  "Tháng Mười Hai",
];

export const formatLongDateVN = (iso) => {
  const d = parseISODate(iso);
  return `${WEEKDAYS_VN[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
};

export const formatDateVN = (iso) => {
  const d = parseISODate(iso);
  return `${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
};

export const formatShortDateVN = (iso) => {
  const d = parseISODate(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
};

let blockSeq = 0;
export const newBlockId = () => `b_${Date.now().toString(36)}_${(blockSeq++).toString(36)}`;

export const createBlock = (type = "paragraph", text = "") => {
  const block = { id: newBlockId(), type, text };
  if (type === "todo") block.checked = false;
  if (type === "heading") block.level = 2;
  return block;
};

export const BLOCK_TYPES = [
  { type: "paragraph", label: "Đoạn văn", hint: "Văn xuôi" },
  { type: "heading", label: "Tiêu đề", hint: "H1 / H2" },
  { type: "todo", label: "Việc cần làm", hint: "Có ô đánh dấu" },
  { type: "callout", label: "Ghi chú nổi bật", hint: "Một điều muốn nhớ" },
  { type: "quote", label: "Trích dẫn", hint: "Một câu nói" },
  { type: "code", label: "Khối mã", hint: "Đoạn mã" },
  { type: "divider", label: "Đường kẻ ngang", hint: "---" },
];

export const blockToText = (block) => (block?.text ? String(block.text) : "");

export const blocksToPlainText = (blocks = []) =>
  (blocks || [])
    .map((b) => blockToText(b).trim())
    .filter(Boolean)
    .join("\n\n");

export const hasMeaningfulContent = (blocks = [], title = "") =>
  Boolean((title || "").trim()) || blocks.some((b) => blockToText(b).trim());

export const makeSnippet = (text, max = 160) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}…`;
};

export const textToBlocks = (text = "") => {
  const parts = String(text || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return [];
  return parts.map((part) => {
    if (part === "---") return createBlock("divider");
    if (part.startsWith("> ")) {
      return createBlock("quote", part.slice(2).trim());
    }
    if (part.startsWith("! ")) {
      return createBlock("callout", part.slice(2).trim());
    }
    if (part.startsWith("## ")) {
      return { ...createBlock("heading", part.slice(3).trim()), level: 2 };
    }
    if (part.startsWith("# ")) {
      return { ...createBlock("heading", part.slice(2).trim()), level: 1 };
    }
    if (/^(?:\[\]|\[ \]|- \[ \]) /.test(part)) {
      return createBlock("todo", part.replace(/^(?:\[\]|\[ \]|- \[ \]) /, ""));
    }
    if (/^[-*] \[( |x|X)\] /.test(part)) {
      const checked = /^[-*] \[(x|X)\]/.test(part);
      return { ...createBlock("todo", part.replace(/^[-*] \[( |x|X)\] /, "")), checked };
    }
    return createBlock("paragraph", part);
  });
};