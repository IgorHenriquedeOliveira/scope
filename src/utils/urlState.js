import LZString from 'lz-string'
import { normalizeResultItems } from './telemetry'

const MAX_SAFE_HASH_LENGTH = 2200

export function buildShareUrl(state) {
  const baseUrl = window.location.href.split('#')[0]

  const fullPayload = {
    meetingTitle: state.meetingTitle || '',
    result: state.result,
    lang: state.lang,
    participants: state.participants,
    duration: state.duration,
    hourlyRate: state.hourlyRate,
    checkedItems: state.checkedItems,
    notes: state.notes || '',
    activeScenarioId: state.activeScenarioId || null,
  }

  let compressed = LZString.compressToEncodedURIComponent(JSON.stringify(fullPayload))
  let truncatedNotes = false

  // Guard against messenger/browser URL truncation when raw transcripts are large
  if (compressed.length > MAX_SAFE_HASH_LENGTH && fullPayload.notes) {
    const compactPayload = { ...fullPayload, notes: '' }
    compressed = LZString.compressToEncodedURIComponent(JSON.stringify(compactPayload))
    truncatedNotes = true
  }

  return {
    url: `${baseUrl}#s=${compressed}`,
    truncatedNotes,
  }
}

export function decodeShareHash(hash) {
  if (!hash || !hash.startsWith('#s=')) return null
  try {
    const compressed = hash.substring(3)
    const decompressed = LZString.decompressFromEncodedURIComponent(compressed)
    if (!decompressed) return null

    const data = JSON.parse(decompressed)
    if (!data || typeof data !== 'object' || !data.result) return null

    const normalizedResult = normalizeResultItems(data.result)

    // Migrate legacy numeric-index checkedItems to stable item IDs if needed
    const rawChecked =
      data.checkedItems && typeof data.checkedItems === 'object' ? data.checkedItems : {}
    const migratedChecked = {}
    normalizedResult.actionItems.forEach((item, idx) => {
      if (Object.prototype.hasOwnProperty.call(rawChecked, item.id)) {
        migratedChecked[item.id] = Boolean(rawChecked[item.id])
      } else if (Object.prototype.hasOwnProperty.call(rawChecked, idx)) {
        migratedChecked[item.id] = Boolean(rawChecked[idx])
      }
    })

    return {
      meetingTitle: typeof data.meetingTitle === 'string' ? data.meetingTitle : '',
      result: normalizedResult,
      lang: data.lang === 'en' ? 'en' : 'pt',
      participants: typeof data.participants === 'number' ? data.participants : 5,
      duration: typeof data.duration === 'number' ? data.duration : 45,
      hourlyRate: typeof data.hourlyRate === 'number' ? data.hourlyRate : 100,
      checkedItems: migratedChecked,
      notes: typeof data.notes === 'string' ? data.notes : '',
      activeScenarioId: data.activeScenarioId || null,
    }
  } catch (error) {
    console.error('Failed to decode shared URL state:', error)
    return null
  }
}

export function clearShareHash() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }
}
