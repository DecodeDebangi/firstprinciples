/**
 * Which reads (concept pages) this browser has opened, for the ticks in a lesson's "In this topic" list.
 * Kept apart from progress.ts (problems and practice cards), so its backups and imports are unchanged.
 */
const KEY = "firstprinciples:reads";

export function readsSeen(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); }
  catch { return new Set(); }
}

export function markRead(id: string) {
  const s = readsSeen();
  if (s.has(id)) return;
  s.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* private mode: nothing to keep */ }
}
