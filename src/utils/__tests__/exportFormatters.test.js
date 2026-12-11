import { describe, it, expect } from 'vitest'
import { TRANSLATIONS } from '../../i18n/translations'
import {
  formatChecklistText,
  formatMarkdownReport,
  generateIcsCalendar,
} from '../exportFormatters'
import { calculateTelemetry, normalizeResultItems } from '../telemetry'

describe('exportFormatters', () => {
  const result = normalizeResultItems({
    executiveSummary: ['Aprovado novo fluxo de preview.'],
    actionItems: [
      { id: 'a1', task: 'Corrigir PDF mobile', owner: 'Ana', deadline: 'Hoje', priority: 'Alta' },
      { id: 'a2', task: 'Alinhar com CS', owner: 'Carlos', deadline: 'Sem prazo', priority: 'Normal' },
    ],
    blindSpots: [{ id: 'b1', category: 'Sem Prazo', detail: 'Alinhamento com CS sem data.' }],
  })

  it('generates RFC 5545 .ics events only for pending (unchecked) tasks', () => {
    const ics = generateIcsCalendar({
      meetingTitle: 'Sync Produto',
      actionItems: result.actionItems,
      checkedItems: { a1: true },
      t: TRANSLATIONS.pt,
    })

    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
    expect(ics).not.toContain('Corrigir PDF mobile')
    expect(ics).toContain('SUMMARY:[Sync Produto] Alinhar com CS')
  })

  it('returns null for .ics when all action items are completed', () => {
    const ics = generateIcsCalendar({
      meetingTitle: 'Sync Produto',
      actionItems: result.actionItems,
      checkedItems: { a1: true, a2: true },
      t: TRANSLATIONS.pt,
    })
    expect(ics).toBeNull()
  })

  it('formats filtered checklists for a single owner', () => {
    const text = formatChecklistText({
      meetingTitle: 'Sync Produto',
      result,
      checkedItems: {},
      t: TRANSLATIONS.pt,
      itemsOverride: [result.actionItems[0]],
      ownerFilterLabel: 'Ana',
    })

    expect(text).toContain('Sync Produto — PLANO DE AÇÃO — PRÓXIMOS PASSOS (Ana)')
    expect(text).toContain('[ ] [Ana] Corrigir PDF mobile')
    expect(text).not.toContain('Alinhar com CS')
  })

  it('formats a complete Markdown report with custom meeting title', () => {
    const telemetry = calculateTelemetry({
      result,
      participants: 4,
      duration: 30,
      hourlyRate: 100,
      checkedItems: { a1: true },
    })

    const md = formatMarkdownReport({
      meetingTitle: 'Sync Produto',
      result,
      telemetry,
      participants: 4,
      duration: 30,
      hourlyRate: 100,
      checkedItems: { a1: true },
      lang: 'pt',
      t: TRANSLATIONS.pt,
    })

    expect(md).toContain('# Sync Produto')
    expect(md).toContain('50% (1/2 concluídas)')
    expect(md).toContain('| [x] Concluído | Corrigir PDF mobile | Ana | `Hoje` | Alta |')
  })
})
