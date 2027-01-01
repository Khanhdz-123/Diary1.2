import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { clearLegacyLocalEntries, getLegacyLocalEntries, localDemoClient } from "@/lib/local-demo";
import { auth, db, firebaseConfigured, isLocalDemo } from "@/lib/firebase";
import { blocksToPlainText } from "@/lib/entry-utils";

const USER_COLLECTION = "users";
const ENTRY_COLLECTION = "entries";
const optimisticEntriesByUid = new Map();
const pendingEntryWritesByUid = new Map();
const pendingTimersByUid = new Map();

function userDoc(uid) {
  return doc(db, USER_COLLECTION, uid);
}

function entriesCollection(uid) {
  return collection(db, USER_COLLECTION, uid, ENTRY_COLLECTION);
}

function entryDoc(uid, date) {
  return doc(db, USER_COLLECTION, uid, ENTRY_COLLECTION, date);
}

function requireCurrentUser() {
  if (!firebaseConfigured || !auth || !db) {
    throw new Error("Firebase chưa được cấu hình đầy đủ.");
  }
  if (!auth.currentUser) throw new Error("Phiên đăng nhập đã hết hạn.");
  return auth.currentUser;
}

function sortAndLimit(items, options = {}) {
  const result = [...items];
  if (options.sort) {
    const descending = options.sort.startsWith("-");
    const key = descending ? options.sort.slice(1) : options.sort;
    result.sort((a, b) =>
      String(a[key] ?? "").localeCompare(String(b[key] ?? "")) * (descending ? -1 : 1),
    );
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

function normalizeLegacyEntries(existing, localEntries = []) {
  const candidates = [];
  if (Array.isArray(existing.entries)) candidates.push(...existing.entries);
  if (Array.isArray(existing.pages)) candidates.push(...existing.pages);

  for (const objectValue of [existing.entries, existing.pages]) {
    if (objectValue && !Array.isArray(objectValue) && typeof objectValue === "object") {
      candidates.push(...Object.entries(objectValue).map(([date, value]) =>
        typeof value === "object" ? { date, ...value } : { date, title: String(value) }));
    }
  }

  candidates.push(...localEntries);
  const byDate = new Map();
  for (const entry of candidates) {
    const date = entry?.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) continue;
    byDate.set(date, {
      ...entry,
      date,
      updated_date: entry.updated_date || entry.updatedAt || new Date().toISOString(),
    });
  }
  return [...byDate.values()];
}

export async function ensureUserDocument(user) {
  if (!firebaseConfigured || !db) throw new Error("Firebase chưa được cấu hình.");
  const reference = userDoc(user.uid);
  const snapshot = await getDoc(reference);
  const existing = snapshot.exists() ? snapshot.data() : {};

  await setDoc(reference, {
    displayName: user.displayName || existing.displayName || "",
    updatedAt: serverTimestamp(),
  }, { merge: true });

  let migrated = false;
  if (!existing.migratedEntriesV2) {
    const localEntries = getLegacyLocalEntries();
    const legacyEntries = normalizeLegacyEntries(existing, localEntries);
    if (legacyEntries.length) {
      let batch = writeBatch(db);
      let batchCount = 0;
      for (const entry of legacyEntries) {
        batch.set(entryDoc(user.uid, entry.date), entry, { merge: true });
        batchCount++;
        if (batchCount === 450) {
          await batch.commit();
          batch = writeBatch(db);
          batchCount = 0;
        }
      }
      if (batchCount) await batch.commit();
      migrated = true;
    }

    await setDoc(reference, {
      migratedEntriesV2: true,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }

  if (migrated && getLegacyLocalEntries().length) clearLegacyLocalEntries();
  return { migrated };
}

export async function updateUserProfileSettings(settings = {}) {
  const user = requireCurrentUser();
  const payload = { updatedAt: serverTimestamp() };
  if (typeof settings.displayName === "string") payload.displayName = settings.displayName;
  if (typeof settings.avatarDataUrl === "string") payload.avatarDataUrl = settings.avatarDataUrl;
  if (typeof settings.theme === "string") payload.theme = settings.theme;
  await setDoc(userDoc(user.uid), payload, { merge: true });
}

export async function getUserProfileSettings() {
  const user = requireCurrentUser();
  const snapshot = await getDoc(userDoc(user.uid));
  return snapshot.exists() ? snapshot.data() : {};
}

function sharedEntryDoc(shareId) {
  return doc(db, "sharedEntries", shareId);
}

function makeShareId() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
}

export async function createOrUpdateSharedEntry(entry, options = {}) {
  const user = requireCurrentUser();
  const profile = await getUserProfileSettings();
  const shareId = options.shareId || makeShareId();
  const showEmotion = typeof options.showEmotion === "boolean"
    ? options.showEmotion
    : true;
  await setDoc(sharedEntryDoc(shareId), {
    ownerId: user.uid,
    ownerName: profile.displayName || user.displayName || user.email || "Người dùng Nhật Ký",
    ownerAvatar: profile.avatarDataUrl || user.photoURL || "",
    date: entry.date,
    title: entry.title || "",
    blocks: Array.isArray(entry.blocks) ? entry.blocks : [],
    coverImage: entry.coverImage || "",
    coverPreset: entry.coverPreset || "",
    coverPositionY: typeof entry.coverPositionY === "number" ? entry.coverPositionY : 50,
    emotion: entry.emotion || "",
    showEmotion,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  await setDoc(entryDoc(user.uid, entry.date), {
    shareId,
    shareShowEmotion: showEmotion,
  }, { merge: true });
  return { shareId, showEmotion };
}

export async function updateSharedEmotion(entry, shareId, showEmotion) {
  if (!shareId) return;
  await setDoc(sharedEntryDoc(shareId), {
    emotion: entry.emotion || "",
    showEmotion,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  await setDoc(entryDoc(requireCurrentUser().uid, entry.date), {
    shareShowEmotion: showEmotion,
  }, { merge: true });
}

export async function stopSharingEntry(entry) {
  const user = requireCurrentUser();
  if (!entry?.shareId) return;
  await deleteDoc(sharedEntryDoc(entry.shareId));
  await setDoc(entryDoc(user.uid, entry.date), {
    shareId: "",
    shareShowEmotion: true,
  }, { merge: true });
  const entries = optimisticEntriesByUid.get(user.uid);
  if (entries) {
    optimisticEntriesByUid.set(
      user.uid,
      entries.map((item) => item.date === entry.date
        ? { ...item, shareId: "", shareShowEmotion: true }
        : item),
    );
  }
}

async function getEntriesForUser(user) {
  const optimistic = optimisticEntriesByUid.get(user.uid);
  if (optimistic) return optimistic;
  const snapshot = await getDocs(entriesCollection(user.uid));
  const entries = snapshot.docs.map((entrySnapshot) => ({
    ...entrySnapshot.data(),
    date: entrySnapshot.data().date || entrySnapshot.id,
  }));
  optimisticEntriesByUid.set(user.uid, entries);
  return entries;
}

function queueEntryWrite(uid, entry) {
  if (!entry?.date) throw new Error("Trang nhật ký cần có ngày YYYY-MM-DD.");
  let pending = pendingEntryWritesByUid.get(uid);
  if (!pending) {
    pending = new Map();
    pendingEntryWritesByUid.set(uid, pending);
  }
  pending.set(entry.date, entry);

  if (pendingTimersByUid.has(uid)) clearTimeout(pendingTimersByUid.get(uid));
  const timer = setTimeout(() => {
    pendingTimersByUid.delete(uid);
    void flushDiaryWrites();
  }, 350);
  pendingTimersByUid.set(uid, timer);
}

export async function flushDiaryWrites() {
  for (const [uid, pending] of pendingEntryWritesByUid.entries()) {
    if (!pending?.size) continue;
    const timer = pendingTimersByUid.get(uid);
    if (timer) clearTimeout(timer);
    pendingTimersByUid.delete(uid);
    pendingEntryWritesByUid.delete(uid);

    writeQueue = writeQueue.catch(() => {}).then(async () => {
      for (const entry of pending.values()) {
        await setDoc(entryDoc(uid, entry.date), entry, { merge: true });
      }
    });
  }
  await writeQueue;
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => void flushDiaryWrites());
  window.addEventListener("beforeunload", () => void flushDiaryWrites());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushDiaryWrites();
  });
}

async function upsertEntryForCurrentUser(payload, id) {
  const user = requireCurrentUser();
  let entries = optimisticEntriesByUid.get(user.uid);
  if (!entries) entries = await getEntriesForUser(user);

  const date = payload.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
    throw new Error("Ngày nhật ký không hợp lệ.");
  }

  const now = new Date().toISOString();
  const existing = entries.find((entry) => entry.date === date);
  const nextEntry = existing
    ? { ...existing, ...payload, date, updated_date: now }
    : {
        ...payload,
        id: id || `entry-${crypto.randomUUID()}`,
        date,
        created_by_id: user.uid,
        created_date: now,
        updated_date: now,
      };

  const nextEntries = existing
    ? entries.map((entry) => (entry.date === date ? nextEntry : entry))
    : [...entries, nextEntry];
  optimisticEntriesByUid.set(user.uid, nextEntries);
  queueEntryWrite(user.uid, nextEntry);
  return nextEntry;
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
    const entries = await getEntriesForUser(requireCurrentUser());
    return entries.find((entry) => entry.id === id || entry.date === id) || null;
  },
  async create(payload) {
    return upsertEntryForCurrentUser(payload);
  },
  async update(id, payload) {
    return upsertEntryForCurrentUser(payload, id);
  },
  async delete(id) {
    const user = requireCurrentUser();
    const entries = await getEntriesForUser(user);
    const entry = entries.find((item) => item.id === id || item.date === id);
    if (!entry?.date) return { id };
    await deleteDoc(entryDoc(user.uid, entry.date));
    optimisticEntriesByUid.set(
      user.uid,
      entries.filter((item) => item.date !== entry.date),
    );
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
