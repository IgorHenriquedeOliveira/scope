export const isUnassignedOwner = (owner) => {
  const normalized = (owner || '').trim().toLowerCase()
  return normalized === '' || normalized === 'não atribuído' || normalized === 'unassigned'
}

export const isMissingDeadline = (deadline) => {
  const normalized = (deadline || '').trim().toLowerCase()
  return normalized === '' || normalized === 'sem prazo' || normalized === 'no deadline'
}

export const normalizePriorityKey = (priority) => {
  const normalized = (priority || '').trim().toLowerCase()
  if (normalized === 'alta' || normalized === 'high') return 'high'
  if (normalized === 'média' || normalized === 'media' || normalized === 'medium') return 'medium'
  return 'normal'
}

export const isItemChecked = (checkedItems, item, index) => {
  if (!checkedItems || typeof checkedItems !== 'object') return false
  if (item?.id && Object.prototype.hasOwnProperty.call(checkedItems, item.id)) {
    return Boolean(checkedItems[item.id])
  }
  return Boolean(checkedItems[index])
}

let idCounter = 0
export function createStableItemId(prefix = 'item') {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`
}

export function normalizeResultItems(rawResult) {
  if (!rawResult || typeof rawResult !== 'object') {
    return { executiveSummary: [], actionItems: [], blindSpots: [] }
  }

  const executiveSummary = Array.isArray(rawResult.executiveSummary)
    ? rawResult.executiveSummary.filter((s) => typeof s === 'string')
    : []

  const actionItems = Array.isArray(rawResult.actionItems)
    ? rawResult.actionItems.map((item, idx) => ({
        id: item?.id || `item-${idx}-${(item?.task || '').slice(0, 12).replace(/\s+/g, '_')}`,
        task: item?.task || '',
        owner: item?.owner || '',
        deadline: item?.deadline || '',
        priority: item?.priority || 'Normal',
      }))
    : []

  const blindSpots = Array.isArray(rawResult.blindSpots)
    ? rawResult.blindSpots.map((spot, idx) => ({
        id: spot?.id || `spot-${idx}`,
        category: spot?.category || '',
        detail: spot?.detail || '',
      }))
    : []

  return { executiveSummary, actionItems, blindSpots }
}

export function inferMeetingTitle(notes, fallback = 'Untitled minutes') {
  if (!notes || typeof notes !== 'string') return fallback
  const firstLine = notes
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean)

  if (!firstLine) return fallback

  const cleaned = firstLine
    .replace(/^#+\s*/, '')
    .replace(/^[-*•]\s*/, '')
    .replace(/:\s*$/, '')
    .trim()

  if (!cleaned) return fallback
  return cleaned.length > 64 ? `${cleaned.slice(0, 61).trim()}...` : cleaned
}

export function isBlindSpotResolvedInTable(category, actionItems = []) {
  const normalized = (category || '').trim().toLowerCase()
  if (normalized.includes('responsável') || normalized.includes('unassigned')) {
    return actionItems.length > 0 && actionItems.every((item) => !isUnassignedOwner(item.owner))
  }
  if (normalized.includes('prazo') || normalized.includes('deadline')) {
    return actionItems.length > 0 && actionItems.every((item) => !isMissingDeadline(item.deadline))
  }
  return false
}

export const calculateTelemetry = ({
  result,
  participants,
  duration,
  hourlyRate,
  checkedItems,
}) => {
  if (!result) return null

  const safeParticipants = Math.max(0, Number(participants) || 0)
  const safeDuration = Math.max(0, Number(duration) || 0)
  const safeRate = Math.max(0, Number(hourlyRate) || 0)
  const cost = safeParticipants * (safeDuration / 60) * safeRate
  const burnPerMin = safeDuration > 0 ? cost / safeDuration : 0

  const actionItems = result.actionItems || []
  const blindSpots = result.blindSpots || []
  const totalAction = actionItems.length
  const completedCount = actionItems.reduce(
    (acc, item, idx) => acc + (isItemChecked(checkedItems, item, idx) ? 1 : 0),
    0
  )

  const unassignedCount = actionItems.filter((item) => isUnassignedOwner(item.owner)).length
  const noDeadlineCount = actionItems.filter((item) => isMissingDeadline(item.deadline)).length

  // Execution progress strictly reflects checked tasks (0% -> 100%)
  const efficiency =
    totalAction === 0 ? 0 : Math.min(100, Math.round((completedCount / totalAction) * 100))

  // Active unresolved blind spots (ignore ones resolved directly in table)
  const activeBlindSpotsCount = blindSpots.filter(
    (spot) => !isBlindSpotResolvedInTable(spot.category, actionItems)
  ).length

  let clarityScore = 100
  if (totalAction === 0) {
    clarityScore = activeBlindSpotsCount === 0 ? 100 : 0
  } else {
    const readinessSum = actionItems.reduce((sum, item) => {
      const ownerScore = isUnassignedOwner(item.owner) ? 0 : 0.5
      const deadlineScore = isMissingDeadline(item.deadline) ? 0 : 0.5
      return sum + ownerScore + deadlineScore
    }, 0)
    clarityScore = Math.round((readinessSum / (totalAction + activeBlindSpotsCount)) * 100)
  }

  const allCompleted = totalAction > 0 && completedCount === totalAction

  let tier = 'high'
  let dotColor = 'bg-[#10B981]'
  if (!allCompleted) {
    if (clarityScore < 45) {
      tier = 'low'
      dotColor = 'bg-[#EF4444]'
    } else if (clarityScore < 75) {
      tier = 'mid'
      dotColor = 'bg-[#F59E0B]'
    }
  }

  const barColor = allCompleted ? 'bg-[#10B981]' : 'bg-accent'

  return {
    cost,
    burnPerMin,
    clarityScore,
    efficiency,
    completedCount,
    totalAction,
    unassignedCount,
    noDeadlineCount,
    allCompleted,
    tier,
    barColor,
    dotColor,
  }
}
