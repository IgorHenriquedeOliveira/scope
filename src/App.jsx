import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AlertCircle, RotateCcw, X } from 'lucide-react'
import { demoScenarios } from './data/demoScenarios'
import { processNotes } from './services/processorService'
import { TRANSLATIONS } from './i18n/translations'
import { parseNotesLocally } from './utils/localNotesParser'
import {
  calculateTelemetry,
  createStableItemId,
  inferMeetingTitle,
  normalizeResultItems,
} from './utils/telemetry'
import { buildShareUrl, clearShareHash, decodeShareHash } from './utils/urlState'
import {
  clearHistoryStorage,
  loadHistory,
  removeHistoryEntry,
  saveHistory,
  upsertHistoryEntry,
} from './utils/historyStore'
import {
  copyToClipboard,
  downloadIcsFile,
  formatAlertsText,
  formatChecklistText,
  formatEmailText,
  formatMarkdownReport,
  generateIcsCalendar,
} from './utils/exportFormatters'
import Header from './components/Header'
import NotesEditor from './components/NotesEditor'
import TelemetryBar from './components/TelemetryBar'
import ExecutiveSummaryCard from './components/ExecutiveSummaryCard'
import ActionItemsList from './components/ActionItemsList'
import BlindSpotsCard from './components/BlindSpotsCard'
import ApiKeyModal from './components/ApiKeyModal'
import HistoryDrawer from './components/HistoryDrawer'

const STORAGE_KEY = 'scope_api_key'

function detectInitialLang() {
  if (typeof window === 'undefined') return 'pt'
  try {
    const queryLang = new URLSearchParams(window.location.search).get('lang')
    if (queryLang === 'pt' || queryLang === 'en') return queryLang
  } catch {
    // Ignore URL search parsing errors
  }
  const browserLang = typeof navigator !== 'undefined' ? navigator.language || '' : ''
  return /^pt/i.test(browserLang) ? 'pt' : 'en'
}

export default function App() {
  const [lang, setLang] = useState(() => detectInitialLang())
  const [isDark, setIsDark] = useState(true)
  const [notes, setNotes] = useState('')
  const [meetingTitle, setMeetingTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState(0)
  const [result, setResult] = useState(null)
  const [apiKey, setApiKey] = useState('')
  const [hasSavedKey, setHasSavedKey] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isSnapshotMode, setIsSnapshotMode] = useState(false)
  const [copiedType, setCopiedType] = useState(null)
  const [shareNotice, setShareNotice] = useState(null)
  const [localNotice, setLocalNotice] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Telemetry state
  const [participants, setParticipants] = useState(5)
  const [duration, setDuration] = useState(45)
  const [hourlyRate, setHourlyRate] = useState(100)

  // Interactive & History state
  const [checkedItems, setCheckedItems] = useState({})
  const [activeOwnerFilter, setActiveOwnerFilter] = useState(null)
  const [isSharedView, setIsSharedView] = useState(false)
  const [activeScenarioId, setActiveScenarioId] = useState(null)
  const [historyEntries, setHistoryEntries] = useState([])
  const [activeHistoryId, setActiveHistoryId] = useState(null)

  const copyTimerRef = useRef(null)
  const abortControllerRef = useRef(null)
  const stageTimerRef = useRef(null)

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/i.test(navigator.platform || '')
  const shortcutLabel = isMac ? '⌘ + Enter' : 'Ctrl + Enter'

  const t = TRANSLATIONS[lang]

  const cancelInFlightRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    if (stageTimerRef.current) {
      clearInterval(stageTimerRef.current)
      stageTimerRef.current = null
    }
  }, [])

  const hydrateFromHash = useCallback(() => {
    const decoded = decodeShareHash(window.location.hash)
    if (!decoded) return

    cancelInFlightRequest()
    setLoading(false)
    setResult(decoded.result)
    setMeetingTitle(
      decoded.meetingTitle ||
        inferMeetingTitle(decoded.notes, TRANSLATIONS[decoded.lang].untitledMeeting)
    )
    setLang(decoded.lang)
    setParticipants(decoded.participants)
    setDuration(decoded.duration)
    setHourlyRate(decoded.hourlyRate)
    setCheckedItems(decoded.checkedItems)
    setNotes(decoded.notes)
    setActiveScenarioId(decoded.activeScenarioId)
    setActiveOwnerFilter(null)
    setActiveHistoryId(null)
    setIsSharedView(true)
    setLocalNotice(false)
    setErrorMsg(null)
  }, [cancelInFlightRequest])

  // Mount initialization: API key, history, shared URL hydration
  useEffect(() => {
    const savedKey = localStorage.getItem(STORAGE_KEY)
    if (savedKey) {
      setApiKey(savedKey)
      setHasSavedKey(true)
    }

    const initialHistory = loadHistory()
    setHistoryEntries(initialHistory)

    const shared = decodeShareHash(window.location.hash)
    if (shared) {
      hydrateFromHash()
    } else {
      const bootLang = detectInitialLang()
      const defaultScenario = demoScenarios[bootLang][0]
      if (defaultScenario) {
        setActiveScenarioId(defaultScenario.id)
        setNotes(defaultScenario.notes)
        setMeetingTitle(defaultScenario.label)
        setResult(normalizeResultItems(defaultScenario.output))
      }
    }

    window.addEventListener('hashchange', hydrateFromHash)
    return () => {
      window.removeEventListener('hashchange', hydrateFromHash)
      cancelInFlightRequest()
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [hydrateFromHash, cancelInFlightRequest])

  // Theme class sync
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDark])

  // Document language & title sync
  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
    document.title = TRANSLATIONS[lang].pageTitle
  }, [lang])

  // Persist current compiled meeting to localStorage history when activeHistoryId is set
  useEffect(() => {
    if (!result || !activeHistoryId) return

    const nowIso = new Date().toISOString()
    setHistoryEntries((prev) => {
      const existing = prev.find((e) => e.id === activeHistoryId)
      const entry = {
        id: activeHistoryId,
        title: meetingTitle || TRANSLATIONS[lang].untitledMeeting,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
        lang,
        notes,
        result,
        participants,
        duration,
        hourlyRate,
        checkedItems,
        activeScenarioId,
      }
      const next = upsertHistoryEntry(prev, entry)
      saveHistory(next)
      return next
    })
  }, [
    result,
    activeHistoryId,
    meetingTitle,
    lang,
    notes,
    participants,
    duration,
    hourlyRate,
    checkedItems,
    activeScenarioId,
  ])

  const handleLanguageChange = (nextLang) => {
    if (nextLang === lang) return
    setLang(nextLang)

    if (activeScenarioId) {
      const matched = demoScenarios[nextLang].find((s) => s.id === activeScenarioId)
      if (matched) {
        setNotes(matched.notes)
        setMeetingTitle(matched.label)
        if (result) {
          setResult(normalizeResultItems(matched.output))
        }
      }
    }
  }

  const telemetry = calculateTelemetry({
    result,
    participants,
    duration,
    hourlyRate,
    checkedItems,
  })

  const handleProcess = useCallback(async () => {
    if (!notes.trim() || loading) return

    cancelInFlightRequest()
    setErrorMsg(null)
    setShareNotice(null)
    setLocalNotice(false)
    setIsSharedView(false)
    setCheckedItems({})
    setActiveOwnerFilter(null)

    const preset =
      demoScenarios[lang].find((s) => s.notes.trim() === notes.trim()) ||
      demoScenarios[lang === 'pt' ? 'en' : 'pt'].find((s) => s.notes.trim() === notes.trim())

    if (preset) {
      setLoading(true)
      setLoadingStage(0)
      setActiveScenarioId(preset.id)
      const newHistoryId = createStableItemId('hist')
      setTimeout(() => {
        const normalizedOutput = normalizeResultItems(preset.output)
        setMeetingTitle(preset.label)
        setResult(normalizedOutput)
        setActiveHistoryId(newHistoryId)
        setLoading(false)
      }, 320)
      return
    }

    if (!apiKey.trim()) {
      setLoading(true)
      setLoadingStage(1)
      setActiveScenarioId(null)
      const newHistoryId = createStableItemId('hist')
      setTimeout(() => {
        const parsedOutput = parseNotesLocally(notes, lang)
        const inferred = inferMeetingTitle(notes, TRANSLATIONS[lang].untitledMeeting)
        setMeetingTitle(inferred)
        setResult(parsedOutput)
        setActiveHistoryId(newHistoryId)
        setLocalNotice(true)
        setLoading(false)
      }, 220)
      return
    }

    const controller = new AbortController()
    abortControllerRef.current = controller
    setLoading(true)
    setLoadingStage(0)
    setActiveScenarioId(null)

    stageTimerRef.current = setInterval(() => {
      setLoadingStage((prev) => (prev < 2 ? prev + 1 : prev))
    }, 900)

    try {
      const res = await processNotes(notes, apiKey, lang, { signal: controller.signal })
      if (controller.signal.aborted) return

      const inferred = inferMeetingTitle(notes, TRANSLATIONS[lang].untitledMeeting)
      setMeetingTitle(inferred)
      setResult(res)
      setActiveHistoryId(createStableItemId('hist'))
    } catch (error) {
      if (error.message === 'REQUEST_ABORTED') return
      const dict = TRANSLATIONS[lang]
      if (error.message === 'INVALID_API_KEY' || error.message === 'API_KEY_MISSING') {
        setErrorMsg(dict.errorKey)
      } else if (error.message === 'RATE_LIMIT_EXCEEDED') {
        setErrorMsg(dict.errorRateLimit)
      } else if (error.message === 'SERVICE_UNAVAILABLE') {
        setErrorMsg(dict.errorUnavailable)
      } else if (error.message === 'REQUEST_TIMEOUT') {
        setErrorMsg(dict.errorTimeout)
      } else if (error.message === 'PARSING_ERROR') {
        setErrorMsg(dict.errorParse)
      } else if (error.message === 'EMPTY_RESULT') {
        setErrorMsg(dict.errorEmptyResult)
      } else {
        setErrorMsg(dict.errorNetwork)
      }
    } finally {
      if (stageTimerRef.current) {
        clearInterval(stageTimerRef.current)
        stageTimerRef.current = null
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      setLoading(false)
    }
  }, [notes, loading, lang, apiKey, cancelInFlightRequest])

  // Global keyboard shortcut: Ctrl/Cmd + Enter to compile
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isModalOpen && !isHistoryOpen && !loading && notes.trim()) {
          e.preventDefault()
          handleProcess()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleProcess, isModalOpen, isHistoryOpen, loading, notes])

  const triggerCopiedFeedback = (type) => {
    setCopiedType(type)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedType(null), 2000)
  }

  const handleShare = async () => {
    if (!result) return
    const { url, truncatedNotes } = buildShareUrl({
      meetingTitle,
      result,
      lang,
      participants,
      duration,
      hourlyRate,
      checkedItems,
      notes,
      activeScenarioId,
    })
    await copyToClipboard(url)
    if (truncatedNotes) {
      setShareNotice(t.linkTrimmedNotice)
      triggerCopiedFeedback('share-trimmed')
      setTimeout(() => setShareNotice(null), 4000)
    } else {
      setShareNotice(null)
      triggerCopiedFeedback('share')
    }
  }

  const handleCopy = async (type, itemsOverride = null, ownerFilterLabel = null) => {
    if (!result) return
    let text = ''
    if (type === 'email') {
      text = formatEmailText({ meetingTitle, result, t })
    } else if (type === 'checklist') {
      text = formatChecklistText({
        meetingTitle,
        result,
        checkedItems,
        t,
        itemsOverride,
        ownerFilterLabel,
      })
    } else if (type === 'alerts') {
      text = formatAlertsText({ result, t })
    } else if (type === 'markdown' && telemetry) {
      text = formatMarkdownReport({
        meetingTitle,
        result,
        telemetry,
        participants,
        duration,
        hourlyRate,
        checkedItems,
        lang,
        t,
      })
    }

    if (text) {
      await copyToClipboard(text)
      triggerCopiedFeedback(type)
    }
  }

  const handleExportCalendar = () => {
    if (!result) return
    const ics = generateIcsCalendar({
      meetingTitle,
      actionItems: result.actionItems,
      checkedItems,
      t,
    })
    if (ics) {
      downloadIcsFile(ics, 'scope-action-plan.ics')
    }
  }

  const handleNotesChange = (nextNotes) => {
    setNotes(nextNotes)
    if (activeScenarioId) {
      const currentScenario = demoScenarios[lang].find((s) => s.id === activeScenarioId)
      if (!currentScenario || currentScenario.notes.trim() !== nextNotes.trim()) {
        setActiveScenarioId(null)
      }
    }
  }

  const loadPreset = (scenario) => {
    cancelInFlightRequest()
    clearShareHash()
    setLoading(false)
    setIsSharedView(false)
    setErrorMsg(null)
    setShareNotice(null)
    setLocalNotice(false)
    setActiveOwnerFilter(null)
    setActiveScenarioId(scenario.id)
    setNotes(scenario.notes)
    setMeetingTitle(scenario.label)
    setResult(normalizeResultItems(scenario.output))
    setCheckedItems({})
    setActiveHistoryId(createStableItemId('hist'))
  }

  const handleClear = () => {
    cancelInFlightRequest()
    clearShareHash()
    setLoading(false)
    setNotes('')
    setMeetingTitle('')
    setResult(null)
    setIsSharedView(false)
    setIsSnapshotMode(false)
    setCheckedItems({})
    setActiveOwnerFilter(null)
    setActiveScenarioId(null)
    setActiveHistoryId(null)
    setErrorMsg(null)
    setShareNotice(null)
    setLocalNotice(false)
  }

  const toggleCheck = (itemId) => {
    setCheckedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }))
  }

  const handleUpdateActionItem = (itemId, field, value) => {
    setActiveScenarioId(null)
    setResult((prev) => {
      if (!prev) return prev
      const nextItems = prev.actionItems.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
      return { ...prev, actionItems: nextItems }
    })
  }

  const handleAddActionItem = () => {
    setActiveScenarioId(null)
    setActiveOwnerFilter(null)
    const newId = createStableItemId('item')
    setResult((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        actionItems: [
          ...prev.actionItems,
          {
            id: newId,
            task: t.newTaskPlaceholder,
            owner: t.unassigned,
            deadline: t.noDeadline,
            priority: t.priorityNormal,
          },
        ],
      }
    })
  }

  const handleRemoveActionItem = (itemId) => {
    setActiveScenarioId(null)
    setResult((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        actionItems: prev.actionItems.filter((item) => item.id !== itemId),
      }
    })
    setCheckedItems((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, itemId)) return prev
      const next = { ...prev }
      delete next[itemId]
      return next
    })
  }

  const handleUpdateSummaryItem = (index, nextText) => {
    setActiveScenarioId(null)
    setResult((prev) => {
      if (!prev) return prev
      const nextSummary = prev.executiveSummary.map((line, idx) =>
        idx === index ? nextText : line
      )
      return { ...prev, executiveSummary: nextSummary }
    })
  }

  const handleDismissSpot = (spotIdOrIndex) => {
    setActiveScenarioId(null)
    setResult((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        blindSpots: prev.blindSpots.filter(
          (spot, idx) => (spot.id || idx) !== spotIdOrIndex
        ),
      }
    })
  }

  const handleSelectHistoryEntry = (entry) => {
    cancelInFlightRequest()
    clearShareHash()
    setLoading(false)
    setIsSharedView(false)
    setErrorMsg(null)
    setShareNotice(null)
    setLocalNotice(false)
    setActiveOwnerFilter(null)
    setLang(entry.lang === 'en' ? 'en' : 'pt')
    setMeetingTitle(entry.title || '')
    setNotes(entry.notes || '')
    setResult(normalizeResultItems(entry.result))
    setParticipants(entry.participants || 5)
    setDuration(entry.duration || 45)
    setHourlyRate(entry.hourlyRate || 100)
    setCheckedItems(entry.checkedItems || {})
    setActiveScenarioId(entry.activeScenarioId || null)
    setActiveHistoryId(entry.id)
    setIsHistoryOpen(false)
  }

  const handleDeleteHistoryEntry = (entryId) => {
    setHistoryEntries((prev) => {
      const next = removeHistoryEntry(prev, entryId)
      saveHistory(next)
      return next
    })
    if (activeHistoryId === entryId) {
      setActiveHistoryId(null)
    }
  }

  const handleClearHistory = () => {
    clearHistoryStorage()
    setHistoryEntries([])
    setActiveHistoryId(null)
  }

  const handleSaveKey = () => {
    const trimmed = apiKey.trim()
    if (!trimmed) return
    localStorage.setItem(STORAGE_KEY, trimmed)
    setApiKey(trimmed)
    setHasSavedKey(true)
    setLocalNotice(false)
    setErrorMsg(null)
    setIsModalOpen(false)
  }

  const handleRemoveKey = () => {
    localStorage.removeItem(STORAGE_KEY)
    setApiKey('')
    setHasSavedKey(false)
  }

  const stageLabels = [t.stageReading, t.stageExtracting, t.stageAuditing]

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark">
      <Header
        lang={lang}
        onLanguageChange={handleLanguageChange}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        hasSavedKey={hasSavedKey}
        onOpenSettings={() => setIsModalOpen(true)}
        historyCount={historyEntries.length}
        onOpenHistory={() => setIsHistoryOpen(true)}
        t={t}
      />

      <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-2.75rem)] overflow-hidden">
        {!isSnapshotMode && (
          <NotesEditor
            notes={notes}
            onNotesChange={handleNotesChange}
            scenarios={demoScenarios[lang]}
            onLoadPreset={loadPreset}
            onClear={handleClear}
            onProcess={handleProcess}
            loading={loading}
            hasResult={Boolean(result)}
            participants={participants}
            onParticipantsChange={setParticipants}
            duration={duration}
            onDurationChange={setDuration}
            hourlyRate={hourlyRate}
            onHourlyRateChange={setHourlyRate}
            shortcutLabel={shortcutLabel}
            t={t}
          />
        )}

        {/* Right Panel: Telemetry & Structured Output */}
        <section
          className={`${
            isSnapshotMode ? 'w-full' : 'lg:w-[56%]'
          } bg-background-light dark:bg-background-dark overflow-y-auto p-3.5 lg:p-4 flex flex-col gap-2.5 relative`}
        >
          {loading && (
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-accent/20 overflow-hidden z-20">
              <div className="h-full bg-accent animate-scope-loading" style={{ width: '35%' }} />
            </div>
          )}

          <div
            className={`flex flex-col gap-4 ${
              isSnapshotMode ? 'max-w-4xl mx-auto w-full' : 'w-full flex-1'
            }`}
          >
            {loading && !result && (
              <div className="card px-4 py-3 flex items-center gap-3 text-xs text-text-secondary-light dark:text-text-secondary-dark animate-scope-in">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shrink-0" />
                <span className="font-mono">{stageLabels[loadingStage]}...</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 rounded-[6px] text-xs text-[#EF4444] animate-scope-in"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span className="font-medium leading-relaxed">{errorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label={t.closeLabel}
                  className="p-0.5 hover:bg-[#EF4444]/10 rounded transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}

            {shareNotice && (
              <div className="flex items-center justify-between gap-3 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark px-3.5 py-2 rounded-[6px] text-[11.5px] text-text-secondary-light dark:text-text-secondary-dark animate-scope-in">
                <span>{shareNotice}</span>
                <button
                  type="button"
                  onClick={() => setShareNotice(null)}
                  aria-label={t.closeLabel}
                  className="p-0.5 hover:text-text-primary-light dark:hover:text-text-primary-dark rounded"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            )}

            {localNotice && !errorMsg && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark px-3.5 py-2 rounded-[6px] text-[11.5px] text-text-secondary-light dark:text-text-secondary-dark animate-scope-in">
                <span>{t.localCompileNotice}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="text-[11px] font-medium text-text-primary-light dark:text-text-primary-dark underline underline-offset-2 hover:opacity-80 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {t.localCompileAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocalNotice(false)}
                    aria-label={t.closeLabel}
                    className="p-0.5 hover:text-text-primary-light dark:hover:text-text-primary-dark rounded"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}

            {isSharedView && result && (
              <div className="flex items-center justify-between gap-3 bg-accent/5 border border-accent/20 px-3.5 py-2.5 rounded-[6px] animate-scope-in">
                <span className="text-xs font-medium text-accent">{t.sharedView}</span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[11px] font-semibold flex items-center gap-1.5 text-accent hover:underline shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
                  {t.newMeeting}
                </button>
              </div>
            )}

            {!result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto py-12 px-4">
                <div className="text-[11px] font-mono text-text-secondary-light/70 dark:text-text-secondary-dark/60 mb-2">
                  {shortcutLabel}
                </div>
                <p className="text-[13px] font-medium text-text-primary-light dark:text-text-primary-dark mb-1.5">
                  {t.emptyStateTitle}
                </p>
                <p className="text-[12.5px] text-text-secondary-light dark:text-text-secondary-dark leading-relaxed mb-5">
                  {t.emptyState}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="text-[11px] text-text-secondary-light dark:text-text-secondary-dark mr-1">
                    {t.emptyQuickLabel}
                  </span>
                  {demoScenarios[lang].map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => loadPreset(scenario)}
                      className="btn-secondary py-1 px-2.5 text-[11.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {scenario.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 animate-scope-in">
                <TelemetryBar
                  meetingTitle={meetingTitle}
                  onMeetingTitleChange={setMeetingTitle}
                  telemetry={telemetry}
                  participants={participants}
                  duration={duration}
                  hourlyRate={hourlyRate}
                  lang={lang}
                  copiedType={copiedType}
                  isSnapshotMode={isSnapshotMode}
                  onToggleSnapshot={() => setIsSnapshotMode((prev) => !prev)}
                  onCopyMarkdown={() => handleCopy('markdown')}
                  onShare={handleShare}
                  t={t}
                />

                <ExecutiveSummaryCard
                  items={result.executiveSummary}
                  copiedType={copiedType}
                  onCopyEmail={() => handleCopy('email')}
                  onUpdateSummaryItem={handleUpdateSummaryItem}
                  t={t}
                />

                <ActionItemsList
                  items={result.actionItems}
                  checkedItems={checkedItems}
                  telemetry={telemetry}
                  copiedType={copiedType}
                  activeOwnerFilter={activeOwnerFilter}
                  onOwnerFilterChange={setActiveOwnerFilter}
                  onToggleCheck={toggleCheck}
                  onUpdateItem={handleUpdateActionItem}
                  onAddItem={handleAddActionItem}
                  onRemoveItem={handleRemoveActionItem}
                  onCopyChecklist={(filtered, filterLabel) =>
                    handleCopy('checklist', filtered, filterLabel)
                  }
                  onExportCalendar={handleExportCalendar}
                  t={t}
                />

                <BlindSpotsCard
                  blindSpots={result.blindSpots}
                  actionItems={result.actionItems}
                  copiedType={copiedType}
                  onCopyAlerts={() => handleCopy('alerts')}
                  onDismissSpot={handleDismissSpot}
                  t={t}
                />
              </div>
            )}
          </div>
        </section>
      </main>

      <ApiKeyModal
        isOpen={isModalOpen}
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        hasSavedKey={hasSavedKey}
        onSave={handleSaveKey}
        onRemove={handleRemoveKey}
        onClose={() => setIsModalOpen(false)}
        t={t}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        entries={historyEntries}
        activeHistoryId={activeHistoryId}
        lang={lang}
        onSelectEntry={handleSelectHistoryEntry}
        onDeleteEntry={handleDeleteHistoryEntry}
        onClearAll={handleClearHistory}
        onClose={() => setIsHistoryOpen(false)}
        t={t}
      />
    </div>
  )
}
