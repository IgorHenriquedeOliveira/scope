import React, { useState, useRef, useEffect } from 'react'
import { Check, Share2, FileCode, Maximize2, Minimize2 } from 'lucide-react'

export default function TelemetryBar({
  meetingTitle,
  onMeetingTitleChange,
  telemetry,
  participants,
  duration,
  hourlyRate,
  lang,
  copiedType,
  isSnapshotMode,
  onToggleSnapshot,
  onCopyMarkdown,
  onShare,
  t,
}) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [draftTitle, setDraftTitle] = useState(meetingTitle || '')
  const titleInputRef = useRef(null)

  useEffect(() => {
    setDraftTitle(meetingTitle || '')
  }, [meetingTitle])

  useEffect(() => {
    if (editingTitle && titleInputRef.current) {
      titleInputRef.current.focus()
      titleInputRef.current.select()
    }
  }, [editingTitle])

  if (!telemetry) return null

  const verdictTitle =
    telemetry.tier === 'low'
      ? t.verdictLowTitle
      : telemetry.tier === 'mid'
      ? t.verdictMidTitle
      : t.verdictHighTitle

  const verdictDesc = telemetry.allCompleted
    ? t.verdictAllDoneDesc
    : telemetry.tier === 'low'
    ? t.verdictLowDesc
    : telemetry.tier === 'mid'
    ? t.verdictMidDesc
    : t.verdictHighDesc

  const locale = lang === 'pt' ? 'pt-BR' : 'en-US'
  const formattedBurn = telemetry.burnPerMin.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  const commitTitle = () => {
    const trimmed = draftTitle.trim()
    onMeetingTitleChange(trimmed || t.untitledMeeting)
    setEditingTitle(false)
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Inline-Editable Meeting Title + Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {editingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  commitTitle()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  setDraftTitle(meetingTitle || '')
                  setEditingTitle(false)
                }
              }}
              placeholder={t.meetingTitlePlaceholder}
              className="w-full max-w-md px-2 py-0.5 text-[14px] font-semibold tracking-tight rounded border border-accent bg-surface-light dark:bg-surface-dark text-text-primary-light dark:text-text-primary-dark outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              title={t.editTitleHint}
              className="text-left text-[14px] font-semibold tracking-tight text-text-primary-light dark:text-text-primary-dark hover:bg-elevated-light/60 dark:hover:bg-elevated-dark/60 px-1.5 py-0.5 -mx-1.5 rounded transition-colors truncate max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {meetingTitle || t.untitledMeeting}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSnapshot}
            title={t.snapshotTooltip}
            className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isSnapshotMode ? (
              <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span className="hidden sm:inline">
              {isSnapshotMode ? t.snapshotExit : t.snapshotEnter}
            </span>
          </button>

          <button
            type="button"
            onClick={onCopyMarkdown}
            className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {copiedType === 'markdown' ? (
              <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <FileCode className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span className={copiedType === 'markdown' ? 'text-[#10B981]' : ''}>
              {copiedType === 'markdown' ? t.copied : t.copyMarkdown}
            </span>
          </button>

          <button
            type="button"
            onClick={onShare}
            className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {copiedType === 'share' ? (
              <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <Share2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span className={copiedType === 'share' ? 'text-[#10B981]' : ''}>
              {copiedType === 'share'
                ? t.linkCopied
                : copiedType === 'share-trimmed'
                ? t.linkCopiedTrimmed
                : t.share}
            </span>
          </button>
        </div>
      </div>

      {/* Hairline-Divided 3-Column Telemetry Strip */}
      <div className="card grid grid-cols-1 sm:grid-cols-[1.18fr_0.86fr_0.96fr] divide-y sm:divide-y-0 sm:divide-x divide-border-light dark:divide-border-dark">
        {/* Estimated Cost */}
        <div className="px-4 py-2 flex flex-col justify-between gap-1">
          <span className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark">
            {t.estimatedCost}
          </span>
          <div className="text-[18px] font-mono font-semibold tabular-nums tracking-tight text-text-primary-light dark:text-text-primary-dark">
            {t.currency}{' '}
            {telemetry.cost.toLocaleString(locale, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <span className="text-[10.5px] font-mono tabular-nums whitespace-nowrap truncate text-text-secondary-light dark:text-text-secondary-dark">
            {participants}p × {duration}m × {t.currency}
            {hourlyRate}
            {t.rateUnit} · {t.currency}
            {formattedBurn}
            {t.perMinUnit}
          </span>
        </div>

        {/* Execution Progress */}
        <div
          title={t.efficiencyTooltip}
          className="px-4 py-2 flex flex-col justify-between gap-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark">
              {t.efficiency}
            </span>
            <span className="text-[10.5px] font-mono tabular-nums whitespace-nowrap truncate text-text-secondary-light dark:text-text-secondary-dark">
              {telemetry.completedCount}/{telemetry.totalAction} {t.tasksDone}
            </span>
          </div>
          <div className="text-[18px] font-mono font-semibold tabular-nums tracking-tight text-text-primary-light dark:text-text-primary-dark">
            {telemetry.efficiency}%
          </div>
          <div className="h-[3px] w-full rounded-full bg-border-light/80 dark:bg-[#242830] overflow-hidden mt-1">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${telemetry.barColor}`}
              style={{ width: `${telemetry.efficiency}%` }}
            />
          </div>
        </div>

        {/* Executive Verdict */}
        <div className="px-4 py-2 flex flex-col justify-between gap-1">
          <span className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark">
            {t.verdict}
          </span>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shrink-0 ${telemetry.dotColor}`} />
            <span className="text-[13px] font-semibold tracking-tight text-text-primary-light dark:text-text-primary-dark">
              {verdictTitle}
            </span>
          </div>
          <p className="text-[11px] text-text-secondary-light dark:text-text-secondary-dark leading-snug">
            {verdictDesc}
          </p>
        </div>
      </div>
    </div>
  )
}
