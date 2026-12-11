import { normalizeResultItems } from '../utils/telemetry'

const MODEL_NAME = 'gemini-2.5-flash'
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const API_URL = `${API_BASE}/${MODEL_NAME}:generateContent`
const DEFAULT_TIMEOUT_MS = 30000

function mapHttpError(status) {
  if (status === 400 || status === 401 || status === 403) {
    return new Error('INVALID_API_KEY')
  }
  if (status === 429) {
    return new Error('RATE_LIMIT_EXCEEDED')
  }
  if (status === 500 || status === 502 || status === 503) {
    return new Error('SERVICE_UNAVAILABLE')
  }
  return new Error('NETWORK_FAILURE')
}

function extractJsonObject(rawText) {
  let cleaned = String(rawText || '').trim()
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  if (!cleaned.startsWith('{')) {
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1)
    }
  }

  return cleaned || '{}'
}

export async function testApiKey(apiKey) {
  const trimmed = (apiKey || '').trim()
  if (!trimmed) {
    throw new Error('API_KEY_MISSING')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  try {
    const response = await fetch(
      `${API_BASE}/${MODEL_NAME}?key=${encodeURIComponent(trimmed)}`,
      { method: 'GET', signal: controller.signal }
    )

    if (!response.ok) {
      throw mapHttpError(response.status)
    }

    return true
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('REQUEST_TIMEOUT')
    }
    if (
      error.message === 'INVALID_API_KEY' ||
      error.message === 'RATE_LIMIT_EXCEEDED' ||
      error.message === 'SERVICE_UNAVAILABLE'
    ) {
      throw error
    }
    throw new Error('NETWORK_FAILURE')
  } finally {
    clearTimeout(timer)
  }
}

export async function processNotes(
  notes,
  apiKey,
  language = 'pt',
  { signal: externalSignal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const trimmedKey = (apiKey || '').trim()
  if (!trimmedKey) {
    throw new Error('API_KEY_MISSING')
  }

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const handleExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer)
      throw new Error('REQUEST_ABORTED')
    }
    externalSignal.addEventListener('abort', handleExternalAbort, { once: true })
  }

  const systemInstruction = `
    You are a Principal Project Engineer and Executive Operations Analyst.
    Transform raw meeting notes into a structured, distribution-ready action plan.
    Strictly forbid conversational filler, greetings, or florid adjectives.
    Output MUST be in ${language === 'pt' ? 'Portuguese (pt-BR)' : 'English (en-US)'}.
    Format the output strictly as a valid JSON object matching the requested schema.
  `

  const prompt = `
    Analyze these meeting notes and extract an executive summary, action items, and blind spots.

    Notes:
    ${notes}

    Required JSON Schema:
    {
      "executiveSummary": ["bullet point 1", "bullet point 2"],
      "actionItems": [
        {
          "task": "description",
          "owner": "name or '${language === 'pt' ? 'Não atribuído' : 'Unassigned'}'",
          "deadline": "date or '${language === 'pt' ? 'Sem prazo' : 'No deadline'}'",
          "priority": "${language === 'pt' ? 'Alta | Média | Normal' : 'High | Medium | Normal'}"
        }
      ],
      "blindSpots": [
        {
          "category": "${language === 'pt' ? 'Sem Responsável | Sem Prazo | Dependência / Risco' : 'Unassigned | No Deadline | Dependency / Risk'}",
          "detail": "objective description"
        }
      ]
    }
  `

  try {
    const response = await fetch(`${API_URL}?key=${encodeURIComponent(trimmedKey)}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction.trim() }],
        },
        contents: [
          {
            parts: [{ text: prompt.trim() }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      await response.json().catch(() => ({}))
      throw mapHttpError(response.status)
    }

    const data = await response.json()
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const sanitized = extractJsonObject(rawText)
    const parsed = JSON.parse(sanitized)

    const fallbackOwner = language === 'pt' ? 'Não atribuído' : 'Unassigned'
    const fallbackDeadline = language === 'pt' ? 'Sem prazo' : 'No deadline'

    const normalized = normalizeResultItems({
      executiveSummary: parsed.executiveSummary,
      actionItems: Array.isArray(parsed.actionItems)
        ? parsed.actionItems.map((item) => ({
            task: item?.task || '',
            owner: item?.owner || fallbackOwner,
            deadline: item?.deadline || fallbackDeadline,
            priority: item?.priority || 'Normal',
          }))
        : [],
      blindSpots: Array.isArray(parsed.blindSpots)
        ? parsed.blindSpots.map((spot) => ({
            category:
              spot?.category ||
              (language === 'pt' ? 'Dependência / Risco' : 'Dependency / Risk'),
            detail: spot?.detail || '',
          }))
        : [],
    })

    if (
      normalized.executiveSummary.length === 0 &&
      normalized.actionItems.length === 0 &&
      normalized.blindSpots.length === 0
    ) {
      throw new Error('EMPTY_RESULT')
    }

    return normalized
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(timedOut ? 'REQUEST_TIMEOUT' : 'REQUEST_ABORTED')
    }
    if (error.name === 'SyntaxError') throw new Error('PARSING_ERROR')
    if (
      error.message === 'INVALID_API_KEY' ||
      error.message === 'RATE_LIMIT_EXCEEDED' ||
      error.message === 'SERVICE_UNAVAILABLE' ||
      error.message === 'API_KEY_MISSING' ||
      error.message === 'EMPTY_RESULT'
    ) {
      throw error
    }
    throw new Error('NETWORK_FAILURE')
  } finally {
    clearTimeout(timer)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', handleExternalAbort)
    }
  }
}
