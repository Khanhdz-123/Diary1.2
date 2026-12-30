import { blocksToPlainText, createBlock } from "@/lib/entry-utils";

const ENTRY_KEY = "diaryflow.local.entries.v1";
const LOCAL_USER = { id: "local-user", email: "local@diaryflow.test", full_name: "Demo local" };

let memoryEntries = null;

function getStorage() {
  return typeof window === "undefined" ? null : window.localStorage;
}

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function makeSampleEntry(days, title, text, emotion) {
  const date = daysAgo(days);
  const blocks = [createBlock("paragraph", text)];
  return {
    id: `sample-${date}`,
    created_by_id: LOCAL_USER.id,
    date,
    title,
    blocks,
    plain_text: blocksToPlainText(blocks),
    emotion,
    emotion_source: "user",
    emotion_reason: "",
    created_date: new Date(`${date}T12:00:00`).toISOString(),
    updated_date: new Date(`${date}T12:00:00`).toISOString(),
  };
}

export function getLegacyLocalEntries() {
  const storage = getStorage();
  if (!storage) return [];
  const saved = storage.getItem(ENTRY_KEY);
  if (!saved) return [];
  try {
    const entries = JSON.parse(saved);
    return Array.isArray(entries) ? entries : [];
  } catch (error) {
    console.error("Could not read local diary entries for migration.", error);
    throw new Error("Nhật ký cục bộ không đọc được nên chưa thể chuyển lên Firestore.");
  }
}

export function clearLegacyLocalEntries() {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(ENTRY_KEY);
  memoryEntries = null;
}

function readEntries() {
  const storage = getStorage();
  if (!storage) return memoryEntries || [];
  const saved = storage.getItem(ENTRY_KEY);
  if (saved !== null) {
    try {
      const entries = JSON.parse(saved);
      return Array.isArray(entries) ? entries : [];
    } catch (error) {
      console.error("Could not read local diary entries.", error);
      return [];
    }
  }

  const samples = [
    makeSampleEntry(0, "Một khoảng lặng cho hôm nay", "Sáng nay mình đi bộ chậm hơn thường lệ. Nắng nhẹ trên con đường quen khiến mọi thứ có vẻ bình yên và vừa vặn.", "calm"),
    makeSampleEntry(1, "Bữa cơm tối", "Cả nhà ăn tối cùng nhau, chẳng có chuyện gì đặc biệt nhưng mình thấy biết ơn vì mọi người vẫn ở đây.", "love"),
    makeSampleEntry(3, "Tin vui nhỏ", "Hoàn thành được việc mình cứ trì hoãn suốt tuần. Tự nhiên thấy nhẹ người và vui hơn mình tưởng.", "joy"),
    makeSampleEntry(6, "Một ngày nhiều việc", "Hôm nay mọi thứ dồn lại cùng lúc, mình hơi bực vì kế hoạch liên tục bị thay đổi. Tối nay sẽ nghỉ ngơi trước đã.", "anger"),
    makeSampleEntry(9, "Nhớ một người bạn cũ", "Nghe lại bài hát ngày trước hai đứa hay nghe. Có chút hoài niệm và buồn, nhưng cũng vui vì đã có quãng thời gian ấy.", "melancholy"),
  ];
  memoryEntries = samples;
  storage.setItem(ENTRY_KEY, JSON.stringify(samples));
  return samples;
}

function writeEntries(entries) {
  memoryEntries = entries;
  const storage = getStorage();
  if (storage) storage.setItem(ENTRY_KEY, JSON.stringify(entries));
}

function matches(entry, query) {
  return Object.entries(query || {}).every(([key, expected]) => {
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      if ("$gte" in expected && entry[key] < expected.$gte) return false;
      if ("$lte" in expected && entry[key] > expected.$lte) return false;
      return true;
    }
    return entry[key] === expected;
  });
}

function sortAndLimit(items, options = {}) {
  const result = [...items];
  if (options.sort) {
    const descending = options.sort.startsWith("-");
    const key = descending ? options.sort.slice(1) : options.sort;
    result.sort((a, b) => String(a[key] ?? "").localeCompare(String(b[key] ?? "")) * (descending ? -1 : 1));
  }
  return { items: result.slice(0, options.limit ?? result.length), count: result.length };
}

const Entry = {
  async list(options) {
    return sortAndLimit(readEntries(), options);
  },
  async filter(query, options) {
    return sortAndLimit(readEntries().filter((entry) => matches(entry, query)), options);
  },
  async get(id) {
    return readEntries().find((entry) => entry.id === id) || null;
  },
  async create(payload) {
    const entries = readEntries();
    const existing = payload.date ? entries.find((entry) => entry.date === payload.date) : null;
    if (existing) {
      const updated = { ...existing, ...payload, updated_date: new Date().toISOString() };
      writeEntries(entries.map((entry) => (entry.id === existing.id ? updated : entry)));
      return updated;
    }
    const record = {
      ...payload,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      created_by_id: LOCAL_USER.id,
      created_date: new Date().toISOString(),
      updated_date: new Date().toISOString(),
    };
    writeEntries([...entries, record]);
    return record;
  },
  async update(id, payload) {
    const entries = readEntries();
    let index = entries.findIndex((entry) => entry.id === id);
    if (index < 0 && payload.date) index = entries.findIndex((entry) => entry.date === payload.date);
    let updated;
    if (index >= 0) {
      updated = { ...entries[index], ...payload, updated_date: new Date().toISOString() };
      entries[index] = updated;
    } else {
      updated = {
        ...payload,
        id,
        created_by_id: LOCAL_USER.id,
        created_date: new Date().toISOString(),
        updated_date: new Date().toISOString(),
      };
      entries.push(updated);
    }
    writeEntries(entries);
    return updated;
  },
  async delete(id) {
    writeEntries(readEntries().filter((entry) => entry.id !== id));
    return { id };
  },
  async aggregate({ groupBy }) {
    const counts = new Map();
    for (const entry of readEntries()) {
      const key = entry[groupBy];
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    }
    return { rows: [...counts].map(([key, count]) => ({ [groupBy]: key, count })) };
  },
};

export const localDemoClient = {
  entities: { Entry },
};

export function searchLocalEntries(query) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  return readEntries()
    .map((entry) => ({
      ...entry,
      searchText: [entry.title, entry.plain_text || blocksToPlainText(entry.blocks)].filter(Boolean).join("\n"),
    }))
    .filter((entry) => entry.searchText.toLocaleLowerCase().includes(normalized))
    .slice(0, 40)
    .map((entry) => {
      const source = entry.searchText.replace(/\s+/g, " ").trim();
      const index = source.toLocaleLowerCase().indexOf(normalized);
      const start = Math.max(0, index - 60);
      const end = Math.min(source.length, index + normalized.length + 90);
      return {
        id: entry.id,
        date: entry.date,
        title: entry.title || "",
        emotion: entry.emotion || null,
        parts: {
          before: `${start ? "…" : ""}${source.slice(start, index)}`,
          hit: source.slice(index, index + normalized.length),
          after: `${source.slice(index + normalized.length, end)}${end < source.length ? "…" : ""}`,
        },
      };
    });
}


