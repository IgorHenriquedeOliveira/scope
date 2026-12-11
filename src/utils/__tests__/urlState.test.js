import { describe, it, expect, beforeEach } from 'vitest'
import LZString from 'lz-string'
import { buildShareUrl, decodeShareHash } from '../urlState'

describe('urlState', () => {
  beforeEach(() => {
    globalThis.window = {
      location: {
        href: 'https://scope.local/',
        origin: 'https://scope.local',
        pathname: '/',
        search: '',
        hash: '',
      },
    }
  })

  it('round-trips meeting state including title and stable checked items', () => {
    const { url, truncatedNotes } = buildShareUrl({
      meetingTitle: 'Daily Engenharia',
      result: {
        executiveSummary: ['Code freeze quinta.'],
        actionItems: [{ id: 'item-1', task: 'Revisar PR', owner: 'Core', deadline: 'Hoje', priority: 'Alta' }],
        blindSpots: [],
      },
      lang: 'pt',
      participants: 5,
      duration: 45,
      hourlyRate: 100,
      checkedItems: { 'item-1': true },
      notes: 'Notas curtas da reunião.',
      activeScenarioId: null,
    })

    expect(truncatedNotes).toBe(false)
    const hash = url.slice(url.indexOf('#s='))
    const decoded = decodeShareHash(hash)

    expect(decoded.meetingTitle).toBe('Daily Engenharia')
    expect(decoded.checkedItems['item-1']).toBe(true)
    expect(decoded.notes).toBe('Notas curtas da reunião.')
  })

  it('omits raw notes when transcript exceeds safe URL length limit', () => {
    const longTranscript = Array.from(
      { length: 250 },
      (_, i) => `Participante ${i % 5}: Discussão detalhada sobre módulo ${i * 17} e código ${Math.sin(i)}.`
    ).join('\n')

    const { url, truncatedNotes } = buildShareUrl({
      meetingTitle: 'Longa Transcrição',
      result: {
        executiveSummary: ['Resumo conciso.'],
        actionItems: [{ id: 'x1', task: 'Entrega', owner: 'Ana', deadline: 'Hoje', priority: 'Alta' }],
        blindSpots: [],
      },
      lang: 'pt',
      participants: 5,
      duration: 60,
      hourlyRate: 100,
      checkedItems: {},
      notes: longTranscript,
    })

    expect(truncatedNotes).toBe(true)
    const hash = url.slice(url.indexOf('#s='))
    const decoded = decodeShareHash(hash)
    expect(decoded.notes).toBe('')
    expect(decoded.result.actionItems).toHaveLength(1)
  })

  it('migrates legacy numeric checkedItems indices to stable item IDs', () => {
    const legacyPayload = {
      result: {
        executiveSummary: [],
        actionItems: [{ task: 'Task A', owner: 'Ana', deadline: 'Hoje', priority: 'Alta' }],
        blindSpots: [],
      },
      lang: 'pt',
      checkedItems: { 0: true },
    }
    const hash = `#s=${LZString.compressToEncodedURIComponent(JSON.stringify(legacyPayload))}`
    const decoded = decodeShareHash(hash)
    const itemId = decoded.result.actionItems[0].id
    expect(decoded.checkedItems[itemId]).toBe(true)
  })
})
