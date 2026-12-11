import { describe, it, expect } from 'vitest'
import {
  calculateTelemetry,
  inferMeetingTitle,
  isBlindSpotResolvedInTable,
  normalizeResultItems,
} from '../telemetry'

describe('calculateTelemetry', () => {
  const sampleResult = normalizeResultItems({
    executiveSummary: ['Code freeze na quinta.'],
    actionItems: [
      { task: 'Revisar PR', owner: 'Core', deadline: 'Hoje', priority: 'Alta' },
      { task: 'Checar Redis', owner: 'Não atribuído', deadline: 'Sem prazo', priority: 'Alta' },
    ],
    blindSpots: [
      { category: 'Sem Responsável', detail: 'Redis sem dono.' },
      { category: 'Sem Prazo', detail: 'Redis sem data.' },
    ],
  })

  it('starts execution at 0% when no tasks are checked and reflects cost and burn rate', () => {
    const telemetry = calculateTelemetry({
      result: sampleResult,
      participants: 6,
      duration: 30,
      hourlyRate: 100,
      checkedItems: {},
    })

    expect(telemetry.cost).toBe(300)
    expect(telemetry.burnPerMin).toBe(10)
    expect(telemetry.efficiency).toBe(0)
    expect(telemetry.completedCount).toBe(0)
    expect(telemetry.tier).toBe('low')
  })

  it('updates execution percentage linearly with checked items and reaches 100%', () => {
    const firstId = sampleResult.actionItems[0].id
    const secondId = sampleResult.actionItems[1].id

    const half = calculateTelemetry({
      result: sampleResult,
      participants: 4,
      duration: 60,
      hourlyRate: 100,
      checkedItems: { [firstId]: true },
    })
    expect(half.efficiency).toBe(50)
    expect(half.allCompleted).toBe(false)

    const full = calculateTelemetry({
      result: sampleResult,
      participants: 4,
      duration: 60,
      hourlyRate: 100,
      checkedItems: { [firstId]: true, [secondId]: true },
    })
    expect(full.efficiency).toBe(100)
    expect(full.allCompleted).toBe(true)
    expect(full.tier).toBe('high')
  })

  it('detects when blind spots are resolved inline in the action items table', () => {
    const resolvedItems = [
      { id: '1', task: 'Revisar PR', owner: 'Core', deadline: 'Hoje', priority: 'Alta' },
      { id: '2', task: 'Checar Redis', owner: 'Ana', deadline: 'Amanhã', priority: 'Alta' },
    ]
    expect(isBlindSpotResolvedInTable('Sem Responsável', resolvedItems)).toBe(true)
    expect(isBlindSpotResolvedInTable('Sem Prazo', resolvedItems)).toBe(true)
    expect(isBlindSpotResolvedInTable('Dependência / Risco', resolvedItems)).toBe(false)
  })

  it('infers a clean meeting title from the first non-empty note line', () => {
    expect(inferMeetingTitle('## Daily Engenharia:\n- Item 1')).toBe('Daily Engenharia')
    expect(inferMeetingTitle('', 'Sem título')).toBe('Sem título')
  })
})
