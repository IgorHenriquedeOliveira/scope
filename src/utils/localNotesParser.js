import { TRANSLATIONS } from '../i18n/translations'
import { createStableItemId, normalizeResultItems } from './telemetry'

const NON_OWNER_PREFIXES = new Set([
  'decidido',
  'decisao',
  'decisão',
  'decision',
  'agreed',
  'confirmado',
  'confirmed',
  'aprovado',
  'approved',
  'alinhado',
  'aligned',
  'nota',
  'notas',
  'note',
  'notes',
  'falta',
  'pendente',
  'pending',
  'bloqueio',
  'bloqueado',
  'blocker',
  'risco',
  'risk',
  'acao',
  'ação',
  'action',
  'todo',
  'resumo',
  'summary',
  'daily',
  'sync',
  'reuniao',
  'reunião',
  'meeting',
  'obs',
])

const DECISION_PREFIX_RE =
  /^(decidido|decis[aã]o|decision|agreed|confirmado|confirmed|aprovado|approved|alinhado)\s*:\s*/i

const BLOCKER_RE =
  /\b(travad[oa]|bloquei[oa]|bloquead[oa]|blocked|blocker|expirou|expired|oscilando|unstable|instabilidade|instability|down|falha|failing|risco|risk)\b/i

const HIGH_URGENCY_RE =
  /\b(urgente|urgent|imediato|immediate|immediately|cr[ií]tic[oa]|critical|asap|agora|hoje|today)\b/i

const ACTION_HINT_RE =
  /\b(revisar|investigar|renovar|documentar|criar|enviar|corrigir|implementar|atualizar|agendar|validar|testar|subir|definir|preparar|ajustar|cobrar|verificar|conferir|falta|precisa|pendente|review|investigate|renew|document|create|send|fix|implement|update|schedule|validate|test|deploy|define|prepare|adjust|check|verify|need to|missing|todo)\b/i

function cleanLine(rawLine) {
  return rawLine
    .replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function isHeaderNoise(line) {
  if (!line || line.length < 4) return true
  if (/^(daily|sync|reuni[aã]o|meeting|ata|call)\b[^:]*:\s*$/i.test(line)) return true
  if (/^\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?:?$/.test(line)) return true
  return false
}

function extractOwnerAndBody(line, t) {
  // Match "[Name] ...", "(Name) ...", or "Name: ..."
  const bracketMatch = line.match(/^(?:\[([^\]]{2,24})\]|\(([^)]{2,24})\))\s*[-:]?\s*(.+)$/)
  if (bracketMatch) {
    const candidate = (bracketMatch[1] || bracketMatch[2] || '').trim()
    const body = (bracketMatch[3] || '').trim()
    if (candidate && body && !NON_OWNER_PREFIXES.has(candidate.toLowerCase())) {
      return { owner: candidate, body }
    }
  }

  const colonMatch = line.match(/^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_.\- ]{1,24}):\s+(.+)$/)
  if (colonMatch) {
    const candidate = colonMatch[1].trim()
    const body = colonMatch[2].trim()
    const wordCount = candidate.split(/\s+/).length
    if (wordCount <= 3 && !NON_OWNER_PREFIXES.has(candidate.toLowerCase())) {
      return { owner: candidate, body }
    }
  }

  const atMention = line.match(/(?:^|\s)@([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_.-]{1,20})\b/)
  if (atMention) {
    const candidate = atMention[1].trim()
    if (!NON_OWNER_PREFIXES.has(candidate.toLowerCase())) {
      const cleanedBody = line.replace(atMention[0], ' ').replace(/\s+/g, ' ').trim()
      return { owner: candidate, body: cleanedBody || line }
    }
  }

  return { owner: t.unassigned, body: line }
}

function extractDeadline(line, t) {
  if (/\b(imediato|immediate|immediately|agora|asap)\b/i.test(line)) {
    return t.lang === 'pt' ? 'Imediato' : 'Immediate'
  }
  if (/\b(hoje|today|eod)\b/i.test(line)) {
    return t.deadlinePresetToday
  }
  if (/\b(amanh[aã]|tomorrow)\b/i.test(line)) {
    return t.deadlinePresetTomorrow
  }
  if (/\b(esta semana|this week|semana que vem|next week)\b/i.test(line)) {
    return t.deadlinePresetWeek
  }

  const dayTimeMatch = line.match(
    /\b(segunda(?:-feira)?|ter[cç]a(?:-feira)?|quarta(?:-feira)?|quinta(?:-feira)?|sexta(?:-feira)?|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday)(?:\s+(?:[aà]s|at)\s+\d{1,2}(?:[:h]\d{0,2})?(?:\s*(?:am|pm))?)?/i
  )
  if (dayTimeMatch) {
    const raw = dayTimeMatch[0].trim()
    return raw.charAt(0).toUpperCase() + raw.slice(1)
  }

  const dateMatch = line.match(/\b(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{4}-\d{2}-\d{2})\b/)
  if (dateMatch) {
    return dateMatch[1]
  }

  return t.noDeadline
}

function detectPriority(line, deadline, t) {
  if (BLOCKER_RE.test(line) || HIGH_URGENCY_RE.test(line)) {
    return t.priorityHigh
  }
  if (deadline !== t.noDeadline || ACTION_HINT_RE.test(line)) {
    return t.priorityMedium
  }
  return t.priorityNormal
}

function formatTaskLabel(body) {
  const cleaned = body
    .replace(DECISION_PREFIX_RE, '')
    .replace(/^(?:falta|precisa(?:\s+de)?|need\s+to|we\s+need\s+to|still\s+need\s+to)\s+/i, '')
    .replace(/\s*[.?]+$/, '')
    .trim()

  if (!cleaned) return body.trim()
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export function parseNotesLocally(rawNotes, language = 'pt') {
  const lang = language === 'en' ? 'en' : 'pt'
  const t = { ...TRANSLATIONS[lang], lang }

  const lines = String(rawNotes || '')
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => !isHeaderNoise(line))

  if (lines.length === 0) {
    return normalizeResultItems({
      executiveSummary: [],
      actionItems: [],
      blindSpots: [],
    })
  }

  const executiveSummary = []
  const actionItems = []
  const blockerLines = []
  const seenTasks = new Set()

  lines.forEach((line) => {
    const isDecision = DECISION_PREFIX_RE.test(line)
    const isBlocker = BLOCKER_RE.test(line)
    const { owner, body } = extractOwnerAndBody(line, t)
    const hasActionVerb = ACTION_HINT_RE.test(body)
    const isQuestion = /\?\s*$/.test(line)

    if (isBlocker) {
      blockerLines.push(line)
    }

    if (isDecision && executiveSummary.length < 4) {
      const summaryLine = formatTaskLabel(line)
      executiveSummary.push(summaryLine.endsWith('.') ? summaryLine : `${summaryLine}.`)
    }

    // Add to action items if actionable, assigned, blocker, or open question
    const shouldAddAction =
      !isDecision || hasActionVerb
        ? hasActionVerb || isBlocker || isQuestion || owner !== t.unassigned
        : false

    if (shouldAddAction && actionItems.length < 8) {
      const task = formatTaskLabel(body)
      const dedupeKey = task.toLowerCase()
      if (!seenTasks.has(dedupeKey)) {
        seenTasks.add(dedupeKey)
        const deadline = extractDeadline(body, t)
        const priority = detectPriority(body, deadline, t)
        actionItems.push({
          id: createStableItemId('item'),
          task,
          owner,
          deadline,
          priority,
        })
      }
    }
  })

  // Guarantee action items for unstructured bullet notes with no explicit verbs
  if (actionItems.length === 0) {
    lines.slice(0, 6).forEach((line) => {
      if (DECISION_PREFIX_RE.test(line)) return
      const { owner, body } = extractOwnerAndBody(line, t)
      const task = formatTaskLabel(body)
      const dedupeKey = task.toLowerCase()
      if (!seenTasks.has(dedupeKey)) {
        seenTasks.add(dedupeKey)
        const deadline = extractDeadline(body, t)
        const priority = detectPriority(body, deadline, t)
        actionItems.push({
          id: createStableItemId('item'),
          task,
          owner,
          deadline,
          priority,
        })
      }
    })
  }

  // Fill executive summary cleanly if fewer than 2 explicit decision bullets
  if (executiveSummary.length < 2) {
    lines.forEach((line) => {
      if (executiveSummary.length >= 3) return
      const formatted = formatTaskLabel(line)
      const sentence = formatted.endsWith('.') ? formatted : `${formatted}.`
      if (!executiveSummary.includes(sentence)) {
        executiveSummary.push(sentence)
      }
    })
  }

  const blindSpots = []
  const unassignedCount = actionItems.filter((item) => item.owner === t.unassigned).length
  const missingDeadlineCount = actionItems.filter((item) => item.deadline === t.noDeadline).length

  if (unassignedCount > 0) {
    blindSpots.push({
      id: createStableItemId('risk'),
      category: t.categoryUnassigned,
      description:
        lang === 'pt'
          ? `${unassignedCount} ${unassignedCount === 1 ? 'entregável está sem responsável' : 'entregáveis estão sem responsável'} definido.`
          : `${unassignedCount} ${unassignedCount === 1 ? 'deliverable has no assigned owner' : 'deliverables have no assigned owners'}.`,
    })
  }

  if (missingDeadlineCount > 0) {
    blindSpots.push({
      id: createStableItemId('risk'),
      category: t.categoryNoDeadline,
      description:
        lang === 'pt'
          ? `${missingDeadlineCount} ${missingDeadlineCount === 1 ? 'item não possui prazo' : 'itens não possuem prazo'} de entrega definido.`
          : `${missingDeadlineCount} ${missingDeadlineCount === 1 ? 'item has no due date' : 'items have no due dates'} defined.`,
    })
  }

  if (blockerLines.length > 0 && blindSpots.length < 3) {
    blindSpots.push({
      id: createStableItemId('risk'),
      category: t.categoryRisk,
      description:
        lang === 'pt'
          ? `Bloqueio detectado nas notas: "${formatTaskLabel(blockerLines[0])}".`
          : `Potential blocker detected in notes: "${formatTaskLabel(blockerLines[0])}".`,
    })
  }

  return normalizeResultItems({
    executiveSummary,
    actionItems,
    blindSpots,
  })
}
