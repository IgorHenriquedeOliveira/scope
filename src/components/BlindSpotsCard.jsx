import React from 'react'
import { Copy, Check, X } from 'lucide-react'
import { isBlindSpotResolvedInTable } from '../utils/telemetry'

function getLocalizedCategory(category, t) {
  const normalized = (category || '').trim().toLowerCase()
  if (normalized.includes('responsável') || normalized === 'unassigned') {
    return t.categoryUnassigned
  }
  if (normalized.includes('prazo') || normalized.includes('deadline')) {
    return t.categoryNoDeadline
  }
  if (normalized.includes('dependência') || normalized.includes('dependency') || normalized.includes('risk')) {
    return t.categoryRisk
  }
  return category
}

function getBlindSpotColor(category) {
  const normalized = (category || '').trim().toLowerCase()
  if (normalized.includes('responsável') || normalized.includes('unassigned')) {
    return 'text-[#EF4444]'
  }
  return 'text-[#F59E0B]'
}

export default function BlindSpotsCard({
  blindSpots,
  actionItems,
  copiedType,
  onCopyAlerts,
  onDismissSpot,
  t,
}) {
  if (!blindSpots || blindSpots.length === 0) return null

  return (
    <div className="card">
      <div className="px-4 py-1.5 border-b border-border-light dark:border-border-dark flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
          <h3 className="text-[12px] font-medium text-text-primary-light dark:text-text-primary-dark">
            {t.unassignedRisks}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCopyAlerts}
          className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {copiedType === 'alerts' ? (
            <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={1.75} />
          ) : (
            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
          <span className={copiedType === 'alerts' ? 'text-[#10B981]' : ''}>
            {copiedType === 'alerts' ? t.copied : t.copyAlerts}
          </span>
        </button>
      </div>
      <div className="divide-y divide-border-light/70 dark:divide-border-dark/70">
        {blindSpots.map((spot, i) => {
          const resolvedInTable = isBlindSpotResolvedInTable(spot.category, actionItems)
          const displayCategory = getLocalizedCategory(spot.category, t)

          return (
            <div
              key={spot.id || i}
              className={`group px-4 py-1.5 flex items-start justify-between gap-3 transition-opacity ${
                resolvedInTable ? 'opacity-55' : ''
              }`}
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-medium ${
                      resolvedInTable ? 'text-[#10B981]' : getBlindSpotColor(spot.category)
                    }`}
                  >
                    {displayCategory}
                  </span>
                  {resolvedInTable && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#10B981]">
                      <Check className="w-3 h-3" strokeWidth={2} />
                      {t.resolvedInTable}
                    </span>
                  )}
                </div>
                <p
                  className={`text-[13px] leading-relaxed ${
                    resolvedInTable
                      ? 'line-through text-text-secondary-light dark:text-text-secondary-dark'
                      : 'text-text-primary-light dark:text-text-primary-dark'
                  }`}
                >
                  {spot.detail}
                </p>
              </div>

              {onDismissSpot && (
                <button
                  type="button"
                  onClick={() => onDismissSpot(spot.id || i)}
                  title={t.resolveSpot}
                  aria-label={t.resolveSpot}
                  className="p-1 rounded text-text-secondary-light/60 dark:text-text-secondary-dark/60 opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light dark:hover:bg-elevated-dark transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
