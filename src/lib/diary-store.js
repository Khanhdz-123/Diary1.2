import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { clearLegacyLocalEntries, getLegacyLocalEntries, localDemoClient } from "@/lib/local-demo";
import { auth, db, firebaseConfigured, isLocalDemo } from "@/lib/firebase";
import { blocksToPlainText } from "@/lib/entry-utils";

const USER_COLLECTION = "users";
let latestEntries = null;
let writeTimer = null;
let writeQueue = Promise.resolve();
const optimisticEntriesByUid = new Map();

function scheduleUserEntriesWrite(entries) {
  latestEntries = entries;
  const user = requireCurrentUser();
  optimisticEntriesByUid.set(user.uid, entries);
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    writeQueue = writeQueue
      .catch(() => {})
      .then(() => flushDiaryWrites());
  }, 350);
  return writeQueue;
}

export async function flushDiaryWrites() {
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  if (!latestEntries) return;
  const entries = latestEntries;
  latestEntries = null;
  const user = requireCurrentUser();
  optimisticEntriesByUid.set(user.uid, entries);
  const reference = userDoc(user.uid);
  writeQueue = writeQueue
    .catch(() => {})
    .then(() => setDoc(reference, {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || "",
      entries,
      updatedAt: serverTimestamp(),
    }, { merge: true }));
  await writeQueue;
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    void flushDiaryWrites();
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

function matches(entry, query = {}) {
  return Object.entries(query).every(([key, expected]) => {
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      if ("$gte" in expected && entry[key] < expected.$gte) return false;
      if ("$lte" in expected && entry[key] > expected.$lte) return false;
      return true;
    }
    return entry[key] === expected;
  });
}

function requireCurrentUser() {
  if (!firebaseConfigured || !auth || !db) {
    throw new Error("Firebase chưa được cấu hình đầy đủ. Hãy điền các biến VITE_FIREBASE_* trong .env.");
  }
  if (!auth.currentUser) throw new Error("Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.");
  return auth.currentUser;
}

function userDoc(uid) {
  return doc(db, USER_COLLECTION, uid);
}

export async function ensureUserDocument(user) {
  if (!firebaseConfigured || !db) throw new Error("Firebase chưa được cấu hình đầy đủ.");
  const legacyEntries = getLegacyLocalEntries();
  const reference = userDoc(user.uid);

  const snapshot = await getDoc(reference);
  const existing = snapshot.exists() ? snapshot.data() : {};
  let entries = Array.isArray(existing.entries) ? existing.entries : [];
  let migrated = false;

  if (entries.length === 0 && legacyEntries.length > 0) {
    entries = legacyEntries;
    migrated = true;
  }

  await setDoc(reference, {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "",
    entries,
    createdAt: existing.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  optimisticEntriesByUid.set(user.uid, entries);

  if (migrated) clearLegacyLocalEntries();
  return { migrated };
}

async function getEntriesForUser(user) {
  const optimistic = optimisticEntriesByUid.get(user.uid);
  if (optimistic) return optimistic;
  const reference = userDoc(user.uid);
  let snapshot = await getDoc(reference);
  if (!snapshot.exists()) {
    await ensureUserDocument(user);
    snapshot = await getDoc(reference);
  }
  const entries = snapshot.data()?.entries;
  const result = Array.isArray(entries) ? entries : [];
  optimisticEntriesByUid.set(user.uid, result);
  return result;
}

async function updateEntriesForCurrentUser(update) {
  const user = requireCurrentUser();
  let entries = optimisticEntriesByUid.get(user.uid);
  if (!entries) {
    const snapshot = await getDoc(userDoc(user.uid));
    const document = snapshot.exists() ? snapshot.data() : {};
    entries = Array.isArray(document.entries) ? document.entries : [];
  }
  const result = update(entries, user);
  const nextEntries = Array.isArray(result?.entries) ? result.entries : entries;
  scheduleUserEntriesWrite(nextEntries);
  return result?.value;
}

const cloudEntries = {
  async list(options) {
    return sortAndLimit(await getEntriesForUser(requireCurrentUser()), options);
  },
  async filter(query, options) {
    const entries = await getEntriesForUser(requireCurrentUser());
    return sortAndLimit(entries.filter((entry) => matches(entry, query)), options);
  },
  async get(id) {
    return (await getEntriesForUser(requireCurrentUser())).find((entry) => entry.id === id) || null;
  },
  async create(payload) {
    const user = requireCurrentUser();
    const now = new Date().toISOString();
    return updateEntriesForCurrentUser((entries) => {
      const existingEntry = payload.date
        ? entries.find((entry) => entry.date === payload.date)
        : null;
      if (existingEntry) {
        const updated = { ...existingEntry, ...payload, updated_date: now };
        const next = entries.map((entry) => (entry.id === existingEntry.id ? updated : entry));
        return { entries: next, value: updated };
      }
      const entry = {
        ...payload,
        id: `entry-${crypto.randomUUID()}`,
        created_by_id: user.uid,
        created_date: now,
        updated_date: now,
      };
      return { entries: [...entries, entry], value: entry };
    });
  },
  async update(id, payload) {
    const now = new Date().toISOString();
    return updateEntriesForCurrentUser((entries) => {
      let index = entries.findIndex((entry) => entry.id === id);
      if (index < 0 && payload.date) {
        index = entries.findIndex((entry) => entry.date === payload.date);
      }
      if (index >= 0) {
        const updated = { ...entries[index], ...payload, updated_date: now };
        const next = [...entries];
        next[index] = updated;
        return { entries: next, value: updated };
      }
      const user = requireCurrentUser();
      const created = {
        ...payload,
        id,
        created_by_id: user.uid,
        created_date: now,
        updated_date: now,
      };
      return { entries: [...entries, created], value: created };
    });
  },
  async delete(id) {
    await updateEntriesForCurrentUser((entries) => ({
      entries: entries.filter((entry) => entry.id !== id),
      value: { id },
    }));
    return { id };
  },
  async aggregate({ groupBy }) {
    const counts = new Map();
    for (const entry of await getEntriesForUser(requireCurrentUser())) {
      const key = entry[groupBy];
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    }
    return { rows: [...counts].map(([key, count]) => ({ [groupBy]: key, count })) };
  },
};

const cloudStore = {
  entities: { Entry: cloudEntries },
};

export const diaryStore = isLocalDemo ? localDemoClient : cloudStore;

export async function searchDiaryEntries(query) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  const page = await diaryStore.entities.Entry.list({ sort: "-date", limit: 500 });
  return page.items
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
