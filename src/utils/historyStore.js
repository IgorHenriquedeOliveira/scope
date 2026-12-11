const HISTORY_STORAGE_KEY = 'scope_history_v1'
const MAX_HISTORY_ENTRIES = 12

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveHistory(entries) {
  try {
    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES))
    )
  } catch (error) {
    console.error('Failed to persist meeting history:', error)
  }
}

export function upsertHistoryEntry(entries, entry) {
  if (!entry || !entry.id || !entry.result) return entries
  const filtered = entries.filter((e) => e.id !== entry.id)
  return [entry, ...filtered].slice(0, MAX_HISTORY_ENTRIES)
}

export function removeHistoryEntry(entries, entryId) {
  return entries.filter((e) => e.id !== entryId)
}

export function clearHistoryStorage() {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
