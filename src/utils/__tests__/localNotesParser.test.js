import { describe, it, expect } from 'vitest'
import { parseNotesLocally } from '../localNotesParser'

describe('parseNotesLocally', () => {
  it('extracts owners, deadlines, decisions, and blind spots from Portuguese notes', () => {
    const notes = `Daily 10/12:
- Marcos: revisar PR do checkout hoje
- Instabilidade no Redis de staging está bloqueando testes
- Decidido: code freeze confirmado para quinta-feira às 18h
- Falta documentar a nova API de Webhooks`

    const result = parseNotesLocally(notes, 'pt')

    expect(result.executiveSummary.length).toBeGreaterThanOrEqual(1)
    expect(result.executiveSummary[0]).toContain('Code freeze confirmado')

    expect(result.actionItems.length).toBeGreaterThanOrEqual(2)
    const marcosTask = result.actionItems.find((item) => item.owner === 'Marcos')
    expect(marcosTask).toBeDefined()
    expect(marcosTask.deadline).toBe('Hoje')
    expect(marcosTask.priority).toBe('Alta')

    const unassignedTask = result.actionItems.find((item) =>
      item.task.toLowerCase().includes('documentar')
    )
    expect(unassignedTask).toBeDefined()
    expect(unassignedTask.owner).toBe('Não atribuído')

    expect(result.blindSpots.some((s) => s.category === 'Sem Responsável')).toBe(true)
    expect(result.blindSpots.some((s) => s.category === 'Sem Prazo')).toBe(true)
  })

  it('extracts English notes with @mentions and explicit dates', () => {
    const notes = `Product Sync:
- @Alice fix oauth token refresh by tomorrow
- Renew staging SSL certificate
- Decision: ship billing webhook on Friday`

    const result = parseNotesLocally(notes, 'en')

    const aliceTask = result.actionItems.find((item) => item.owner === 'Alice')
    expect(aliceTask).toBeDefined()
    expect(aliceTask.deadline).toBe('Tomorrow')

    expect(result.blindSpots.some((s) => s.category === 'Unassigned')).toBe(true)
  })

  it('returns empty collections for blank input', () => {
    const result = parseNotesLocally('   \n  ', 'en')
    expect(result.executiveSummary).toEqual([])
    expect(result.actionItems).toEqual([])
    expect(result.blindSpots).toEqual([])
  })
})
