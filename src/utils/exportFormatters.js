import {
  isItemChecked,
  isMissingDeadline,
  isUnassignedOwner,
  normalizePriorityKey,
} from './telemetry'

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      return true
    } catch {
      return false
    }
  }
}

function getLocalizedPriority(priority, t) {
  const key = normalizePriorityKey(priority)
  if (key === 'high') return t.priorityHigh
  if (key === 'medium') return t.priorityMedium
  return t.priorityNormal
}

export function formatEmailText({ meetingTitle, result, t }) {
  const titleLine = meetingTitle ? `${meetingTitle.toUpperCase()}\n\n` : ''
  const summaryBlock = `${t.emailHeaderSummary}\n${result.executiveSummary
    .map((s) => `• ${s}`)
    .join('\n')}`

  const actionsBlock = `${t.emailHeaderActions}\n${result.actionItems
    .map((item) => {
      const owner = isUnassignedOwner(item.owner) ? t.unassigned : item.owner
      const deadline = isMissingDeadline(item.deadline) ? t.noDeadline : item.deadline
      return `- [${owner}] ${item.task} (${t.deadline}: ${deadline})`
    })
    .join('\n')}`

  const risksBlock =
    result.blindSpots.length > 0
      ? `\n\n${t.emailHeaderRisks}\n${result.blindSpots
          .map((b) => `- [${b.category}] ${b.detail}`)
          .join('\n')}`
      : ''

  return `${titleLine}${summaryBlock}\n\n${actionsBlock}${risksBlock}`
}

export function formatChecklistText({
  meetingTitle,
  result,
  checkedItems,
  t,
  itemsOverride = null,
  ownerFilterLabel = null,
}) {
  const targetItems = itemsOverride || result.actionItems || []
  const prefix = meetingTitle ? `${meetingTitle} — ` : ''
  const filterSuffix = ownerFilterLabel ? ` (${ownerFilterLabel})` : ''
  const header = `${prefix}${t.checklistHeader}${filterSuffix}\n`
  const lines = targetItems
    .map((item, idx) => {
      const mark = isItemChecked(checkedItems, item, idx) ? '[x]' : '[ ]'
      const owner = isUnassignedOwner(item.owner) ? t.unassigned : item.owner
      const deadline = isMissingDeadline(item.deadline) ? t.noDeadline : item.deadline
      return `${mark} [${owner}] ${item.task} (${t.deadline}: ${deadline})`
    })
    .join('\n')
  return `${header}${lines}`
}

export function formatAlertsText({ result, t }) {
  const header = `${t.alertsHeader}\n`
  const lines = result.blindSpots.map((b) => `[${b.category}] ${b.detail}`).join('\n')
  return `${header}${lines}`
}

export function formatMarkdownReport({
  meetingTitle,
  result,
  telemetry,
  participants,
  duration,
  hourlyRate,
  checkedItems,
  lang,
  t,
}) {
  const formattedCost = `${t.currency} ${telemetry.cost.toLocaleString(
    lang === 'pt' ? 'pt-BR' : 'en-US',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  )}`
  const verdictLabel = telemetry.allCompleted
    ? `${t.verdictHighTitle} — ${t.verdictAllDoneDesc}`
    : telemetry.tier === 'low'
    ? `${t.verdictLowTitle} — ${t.verdictLowDesc}`
    : telemetry.tier === 'mid'
    ? `${t.verdictMidTitle} — ${t.verdictMidDesc}`
    : `${t.verdictHighTitle} — ${t.verdictHighDesc}`

  const lines = []
  lines.push(`# ${meetingTitle || t.markdownTitle}`)
  lines.push('')
  lines.push(`## ${t.markdownTelemetry}`)
  lines.push(
    `- **${t.estimatedCost}:** ${formattedCost} (${participants}p × ${duration}m × ${t.currency}${hourlyRate}${t.rateUnit})`
  )
  lines.push(
    `- **${t.efficiency}:** ${telemetry.efficiency}% (${telemetry.completedCount}/${telemetry.totalAction} ${t.tasksDone})`
  )
  lines.push(`- **${t.verdict}:** ${verdictLabel}`)
  lines.push('')
  lines.push(`## ${t.executiveBrief}`)
  result.executiveSummary.forEach((item) => {
    lines.push(`- ${item}`)
  })
  lines.push('')
  lines.push(`## ${t.actionItems}`)
  lines.push(`| Status | ${t.task} | ${t.owner} | ${t.deadline} | ${t.priority} |`)
  lines.push('| --- | --- | --- | --- | --- |')
  result.actionItems.forEach((item, idx) => {
    const checked = isItemChecked(checkedItems, item, idx)
    const status = checked ? `[x] ${t.markdownStatusDone}` : `[ ] ${t.markdownStatusPending}`
    const owner = isUnassignedOwner(item.owner) ? t.unassigned : item.owner
    const deadline = isMissingDeadline(item.deadline) ? t.noDeadline : item.deadline
    const priority = getLocalizedPriority(item.priority, t)
    const safeTask = (item.task || '').replace(/\|/g, '\\|')
    lines.push(`| ${status} | ${safeTask} | ${owner} | \`${deadline}\` | ${priority} |`)
  })

  if (result.blindSpots.length > 0) {
    lines.push('')
    lines.push(`## ${t.unassignedRisks}`)
    result.blindSpots.forEach((spot) => {
      lines.push(`- **[${spot.category}]** ${spot.detail}`)
    })
  }

  return lines.join('\n')
}

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

function pad2(num) {
  return String(num).padStart(2, '0')
}

function formatIcsLocalDateTime(date) {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  )
}

function formatIcsUtcStamp(date) {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  )
}

function resolveDeadlineDate(deadlineStr, offsetIndex = 0) {
  const now = new Date()
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0)
  const text = (deadlineStr || '').trim().toLowerCase()

  if (!text || isMissingDeadline(text)) {
    const nextDay = new Date(base)
    nextDay.setDate(base.getDate() + 1)
    nextDay.setMinutes(offsetIndex * 30)
    return { date: nextDay, hasExplicitDeadline: false }
  }

  const isoMatch = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 9, 0, 0)
    d.setMinutes(offsetIndex * 30)
    return { date: d, hasExplicitDeadline: true }
  }

  const slashMatch = text.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/)
  if (slashMatch) {
    const day = Number(slashMatch[1])
    const month = Number(slashMatch[2]) - 1
    let year = slashMatch[3] ? Number(slashMatch[3]) : now.getFullYear()
    if (year < 100) year += 2000
    const d = new Date(year, month, day, 9, 0, 0)
    if (!slashMatch[3] && d < base) d.setFullYear(year + 1)
    d.setMinutes(offsetIndex * 30)
    return { date: d, hasExplicitDeadline: true }
  }

  if (/(imediato|immediate|hoje|today)/.test(text)) {
    const d = new Date(now)
    d.setHours(Math.min(18, Math.max(9, now.getHours() + 1)), offsetIndex * 30, 0, 0)
    return { date: d, hasExplicitDeadline: true }
  }

  if (/(amanhã|amanha|tomorrow)/.test(text)) {
    const d = new Date(base)
    d.setDate(base.getDate() + 1)
    d.setMinutes(offsetIndex * 30)
    return { date: d, hasExplicitDeadline: true }
  }

  if (/(esta semana|essa semana|this week)/.test(text)) {
    const dayOfWeek = base.getDay()
    const daysUntilFriday = dayOfWeek <= 5 ? 5 - dayOfWeek : 0
    const d = new Date(base)
    d.setDate(base.getDate() + daysUntilFriday)
    d.setMinutes(offsetIndex * 30)
    return { date: d, hasExplicitDeadline: true }
  }

  const dayNumMatch = text.match(/(?:dia\s*)?(\d{1,2})(?:st|nd|rd|th)?/)
  if (dayNumMatch) {
    const targetDay = Number(dayNumMatch[1])
    if (targetDay >= 1 && targetDay <= 31) {
      const d = new Date(now.getFullYear(), now.getMonth(), targetDay, 9, 0, 0)
      if (d < base) d.setMonth(d.getMonth() + 1)
      d.setMinutes(offsetIndex * 30)
      return { date: d, hasExplicitDeadline: true }
    }
  }

  const weekdayMap = [
    { re: /domingo|sunday/, day: 0 },
    { re: /segunda|monday/, day: 1 },
    { re: /terça|terca|tuesday/, day: 2 },
    { re: /quarta|wednesday/, day: 3 },
    { re: /quinta|thursday/, day: 4 },
    { re: /sexta|friday/, day: 5 },
    { re: /sábado|sabado|saturday/, day: 6 },
  ]
  for (const entry of weekdayMap) {
    if (entry.re.test(text)) {
      const diff = (entry.day - base.getDay() + 7) % 7 || 7
      const d = new Date(base)
      d.setDate(base.getDate() + diff)
      d.setMinutes(offsetIndex * 30)
      return { date: d, hasExplicitDeadline: true }
    }
  }

  const fallback = new Date(base)
  fallback.setDate(base.getDate() + 1)
  fallback.setMinutes(offsetIndex * 30)
  return { date: fallback, hasExplicitDeadline: false }
}

export function generateIcsCalendar({ meetingTitle, actionItems, checkedItems, t }) {
  const pendingItems = actionItems
    .map((item, idx) => ({ item, idx }))
    .filter(({ item, idx }) => !isItemChecked(checkedItems, item, idx))

  if (pendingItems.length === 0) return null

  const now = new Date()
  const dtStamp = formatIcsUtcStamp(now)
  const eventPrefix = meetingTitle ? `[${meetingTitle}]` : '[Scope]'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Scope//Meeting Action Compiler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]

  pendingItems.forEach(({ item, idx }, orderIdx) => {
    const { date: startDate, hasExplicitDeadline } = resolveDeadlineDate(item.deadline, orderIdx)
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000)
    const owner = isUnassignedOwner(item.owner) ? t.unassigned : item.owner
    const deadline = isMissingDeadline(item.deadline) ? t.noDeadline : item.deadline
    const priority = getLocalizedPriority(item.priority, t)

    const descParts = [
      `${t.owner}: ${owner}`,
      `${t.deadline}: ${deadline}`,
      `${t.priority}: ${priority}`,
      t.icsCalendarDescription,
    ]
    if (!hasExplicitDeadline) {
      descParts.push(t.icsNoDeadlineNote)
    }

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:scope-${now.getTime()}-${idx}@scope.local`)
    lines.push(`DTSTAMP:${dtStamp}`)
    lines.push(`DTSTART:${formatIcsLocalDateTime(startDate)}`)
    lines.push(`DTEND:${formatIcsLocalDateTime(endDate)}`)
    lines.push(`SUMMARY:${escapeIcsText(`${eventPrefix} ${item.task}`)}`)
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`)
    lines.push('END:VEVENT')
  })

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcsFile(icsContent, filename = 'scope-action-plan.ics') {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
