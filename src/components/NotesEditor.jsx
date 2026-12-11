import React, { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Trash2,
  Loader2,
  Upload,
  FileText,
  Check,
  AlertCircle,
  X,
} from 'lucide-react'
import { parseTranscript } from '../utils/transcriptParser'

const RATE_OPTIONS = [60, 100, 150, 200, 250]
const SUPPORTED_EXTENSIONS = ['.vtt', '.srt', '.txt']

export default function NotesEditor({
  notes,
  onNotesChange,
  scenarios,
  onLoadPreset,
  onClear,
  onProcess,
  loading,
  hasResult,
  participants,
  onParticipantsChange,
  duration,
  onDurationChange,
  hourlyRate,
  onHourlyRateChange,
  shortcutLabel,
  t,
}) {
  const [isDragging, setIsDragging] = useState(false)
  const [importNotice, setImportNotice] = useState(null)
  const [isCustomRate, setIsCustomRate] = useState(() => !RATE_OPTIONS.includes(hourlyRate))
  const [rateMenuOpen, setRateMenuOpen] = useState(false)

  const participantsInputRef = useRef(null)
  const durationInputRef = useRef(null)
  const customRateInputRef = useRef(null)
  const rateMenuRef = useRef(null)
  const fileInputRef = useRef(null)
  const dragDepthRef = useRef(0)

  useEffect(() => {
    if (!rateMenuOpen) return
    const handleOutside = (e) => {
      if (rateMenuRef.current && !rateMenuRef.current.contains(e.target)) {
        setRateMenuOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setRateMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [rateMenuOpen])

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0

  const showNotice = (type, message) => {
    setImportNotice({ type, message })
    setTimeout(() => setImportNotice(null), 3500)
  }

  const handleTranscriptFile = async (file) => {
    if (!file) return
    const lowerName = file.name.toLowerCase()
    const isSupported = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))

    if (!isSupported) {
      showNotice('error', t.transcriptInvalidType)
      return
    }

    try {
      const raw = await file.text()
      const { text, speakerCount } = parseTranscript(raw, file.name)
      if (text) {
        onNotesChange(text)
        if (speakerCount > 0) {
          onParticipantsChange(speakerCount)
          const speakerLabel = speakerCount === 1 ? t.speakerDetected : t.speakersDetected
          showNotice('success', `${t.transcriptImported}: ${file.name} · ${speakerCount} ${speakerLabel}`)
        } else {
          showNotice('success', `${t.transcriptImported}: ${file.name}`)
        }
      }
    } catch {
      showNotice('error', t.transcriptInvalidType)
    }
  }

  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current += 1
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDragging(true)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) {
      handleTranscriptFile(file)
    }
  }

  const showCustomInput = isCustomRate || !RATE_OPTIONS.includes(hourlyRate)

  return (
    <section
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="lg:w-[44%] flex flex-col border-b lg:border-b-0 lg:border-r border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark min-h-[340px] lg:min-h-0 relative"
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-2 z-20 rounded-md border border-dashed border-accent bg-surface-light/95 dark:bg-surface-dark/95 flex flex-col items-center justify-center gap-2 p-6 text-center pointer-events-none">
          <FileText
            className="w-5 h-5 text-text-secondary-light dark:text-text-secondary-dark"
            strokeWidth={1.5}
          />
          <p className="text-xs font-medium text-text-primary-light dark:text-text-primary-dark max-w-xs">
            {t.dropTranscriptHint}
          </p>
        </div>
      )}

      {/* Precision 3-Column Parameter Bar */}
      <div className="grid grid-cols-3 divide-x divide-border-light dark:divide-border-dark border-b border-border-light dark:border-border-dark">
        <div
          onClick={() => participantsInputRef.current?.focus()}
          className="px-4 py-2.5 cursor-text hover:bg-elevated-light/50 dark:hover:bg-elevated-dark/40 transition-colors"
        >
          <div className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark mb-0.5 truncate">
            {t.participants}
          </div>
          <input
            ref={participantsInputRef}
            type="number"
            min={1}
            max={999}
            value={participants}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10)
              onParticipantsChange(Number.isNaN(val) ? 0 : Math.max(0, Math.min(999, val)))
            }}
            aria-label={t.participants}
            className="w-full bg-transparent text-[13px] font-mono font-medium tabular-nums outline-none text-text-primary-light dark:text-text-primary-dark focus-visible:ring-1 focus-visible:ring-accent rounded"
          />
        </div>

        <div
          onClick={() => durationInputRef.current?.focus()}
          className="px-4 py-2.5 cursor-text hover:bg-elevated-light/50 dark:hover:bg-elevated-dark/40 transition-colors"
        >
          <div className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark mb-0.5 truncate">
            {t.duration}
          </div>
          <div className="flex items-baseline gap-1">
            <input
              ref={durationInputRef}
              type="number"
              min={5}
              max={600}
              step={5}
              value={duration}
              style={{ width: `${Math.max(2, String(duration).length + 0.5)}ch` }}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10)
                onDurationChange(Number.isNaN(val) ? 0 : Math.max(0, Math.min(600, val)))
              }}
              aria-label={t.duration}
              className="bg-transparent text-[13px] font-mono font-medium tabular-nums outline-none text-text-primary-light dark:text-text-primary-dark focus-visible:ring-1 focus-visible:ring-accent rounded"
            />
            <span className="text-[11.5px] font-mono text-text-secondary-light dark:text-text-secondary-dark">
              min
            </span>
          </div>
        </div>

        <div className="px-4 py-2.5 hover:bg-elevated-light/50 dark:hover:bg-elevated-dark/40 transition-colors">
          <div className="text-[11px] font-medium text-text-secondary-light dark:text-text-secondary-dark mb-0.5 truncate">
            {t.hourlyRate}
          </div>
          {showCustomInput ? (
            <div className="flex items-center gap-1">
              <span className="text-[12px] font-mono text-text-secondary-light dark:text-text-secondary-dark">
                {t.currency}
              </span>
              <input
                ref={customRateInputRef}
                type="number"
                min={1}
                max={9999}
                value={hourlyRate}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10)
                  onHourlyRateChange(Number.isNaN(val) ? 0 : Math.max(0, Math.min(9999, val)))
                }}
                aria-label={t.customRateLabel}
                className="w-14 bg-transparent text-[13px] font-mono font-medium tabular-nums outline-none text-text-primary-light dark:text-text-primary-dark focus-visible:ring-1 focus-visible:ring-accent rounded"
              />
              <button
                type="button"
                onClick={() => {
                  setIsCustomRate(false)
                  if (!RATE_OPTIONS.includes(hourlyRate)) {
                    onHourlyRateChange(100)
                  }
                }}
                title={t.hourlyRate}
                aria-label={t.closeLabel}
                className="p-0.5 text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark rounded"
              >
                <X className="w-3 h-3" strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <div ref={rateMenuRef} className="relative inline-block">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={rateMenuOpen}
                aria-label={t.hourlyRate}
                onClick={() => setRateMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-[13px] font-mono font-medium tabular-nums text-text-primary-light dark:text-text-primary-dark rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
              >
                <span>
                  {t.currency} {hourlyRate}
                  {t.rateUnit}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-text-secondary-light dark:text-text-secondary-dark transition-transform ${
                    rateMenuOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.5}
                />
              </button>
              {rateMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.hourlyRate}
                  className="absolute left-0 top-full mt-1.5 z-30 min-w-[132px] rounded-[6px] border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark shadow-lg py-1"
                >
                  {RATE_OPTIONS.map((rate) => {
                    const selected = hourlyRate === rate
                    return (
                      <button
                        key={rate}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onHourlyRateChange(rate)
                          setRateMenuOpen(false)
                        }}
                        className={`w-full px-3 py-1.5 text-left text-[12px] font-mono tabular-nums flex items-center justify-between transition-colors hover:bg-elevated-light dark:hover:bg-elevated-dark ${
                          selected
                            ? 'text-text-primary-light dark:text-text-primary-dark font-medium'
                            : 'text-text-secondary-light dark:text-text-secondary-dark'
                        }`}
                      >
                        <span>
                          {t.currency} {rate}
                          {t.rateUnit}
                        </span>
                        {selected && <Check className="w-3 h-3 text-[#10B981]" strokeWidth={2} />}
                      </button>
                    )
                  })}
                  <div className="my-1 border-t border-border-light dark:border-border-dark" />
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      setRateMenuOpen(false)
                      setIsCustomRate(true)
                      setTimeout(() => customRateInputRef.current?.focus(), 0)
                    }}
                    className="w-full px-3 py-1.5 text-left text-[11.5px] text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light dark:hover:bg-elevated-dark transition-colors"
                  >
                    {t.customRateOption}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scenarios + Import Transcript Bar */}
      <div className="px-4 py-2 border-b border-border-light dark:border-border-dark flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 bg-background-light/40 dark:bg-background-dark/30">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {scenarios.map((s) => {
            const isSelected = notes.trim() === s.notes.trim()
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onLoadPreset(s)}
                className={`px-2 py-1 text-[11px] rounded-[5px] transition-colors font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isSelected
                    ? 'bg-elevated-light dark:bg-elevated-dark text-text-primary-light dark:text-text-primary-dark border border-border-light dark:border-border-dark'
                    : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light/60 dark:hover:bg-elevated-dark/60 border border-transparent'
                }`}
              >
                {s.label}
              </button>
            )
          })}
        </div>

        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".vtt,.srt,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleTranscriptFile(file)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t.importTranscriptTooltip}
            className="btn-secondary py-1 px-2 text-[11px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Upload className="w-3 h-3" strokeWidth={1.5} />
            <span>{t.importTranscript}</span>
          </button>
        </div>
      </div>

      {/* Notes Textarea */}
      <div className="p-4 flex-1 flex flex-col min-h-0">
        {importNotice && (
          <div
            className={`mb-2.5 px-2.5 py-1.5 rounded-[5px] border text-[11px] font-medium flex items-center gap-1.5 animate-scope-in ${
              importNotice.type === 'error'
                ? 'bg-[#EF4444]/10 border-[#EF4444]/25 text-[#EF4444]'
                : 'bg-[#10B981]/10 border-[#10B981]/25 text-[#10B981]'
            }`}
          >
            {importNotice.type === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            ) : (
              <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            )}
            <span className="truncate">{importNotice.message}</span>
          </div>
        )}

        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          className="flex-1 bg-transparent border-none outline-none resize-none text-[13.5px] font-sans leading-[1.65] text-text-primary-light dark:text-text-primary-dark placeholder:text-text-secondary-light/60 dark:placeholder:text-text-secondary-dark/50 focus-visible:ring-1 focus-visible:ring-accent/40 rounded"
        />
      </div>

      {/* Balanced Action Footer */}
      <div className="px-4 py-2.5 border-t border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-text-secondary-light dark:text-text-secondary-dark font-mono tabular-nums">
            {wordCount} {wordCount === 1 ? t.word : t.words}
          </span>
          <button
            type="button"
            onClick={onClear}
            disabled={!notes && !hasResult}
            className="text-[11px] flex items-center gap-1 text-text-secondary-light dark:text-text-secondary-dark hover:text-[#EF4444] disabled:opacity-30 disabled:pointer-events-none transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1 py-0.5"
          >
            <Trash2 className="w-3 h-3" strokeWidth={1.5} />
            <span>{t.clear}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onProcess}
          disabled={loading || !notes.trim()}
          className="btn-primary py-1.5 px-3.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-surface-dark"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
              <span>{t.processing}</span>
            </>
          ) : (
            <>
              <span>{t.process}</span>
              <span className="hidden sm:inline-flex items-center text-[10px] font-mono opacity-60 group-hover:opacity-90 transition-opacity">
                {shortcutLabel}
              </span>
            </>
          )}
        </button>
      </div>
    </section>
  )
}
