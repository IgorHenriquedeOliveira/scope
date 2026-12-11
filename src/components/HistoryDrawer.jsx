import React, { useEffect, useRef } from 'react'
import { X, Trash2, Clock } from 'lucide-react'
import { isItemChecked } from '../utils/telemetry'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function HistoryDrawer({
  isOpen,
  entries,
  activeHistoryId,
  lang,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
  onClose,
  t,
}) {
  const drawerRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement
      setTimeout(() => {
        const closeBtn = drawerRef.current?.querySelector('button')
        closeBtn?.focus()
      }, 0)
    } else if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
      previousFocusRef.current.focus()
      previousFocusRef.current = null
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR))
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const locale = lang === 'pt' ? 'pt-BR' : 'en-US'

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-history-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
    >
      <aside
        ref={drawerRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-surface-light dark:bg-surface-dark border-l border-border-light dark:border-border-dark flex flex-col shadow-2xl animate-scope-in"
      >
        <div className="px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center justify-between">
          <h3
            id="scope-history-title"
            className="text-[13px] font-medium text-text-primary-light dark:text-text-primary-dark"
          >
            {t.historyTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="p-1 text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light dark:hover:bg-elevated-dark rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border-light dark:divide-border-dark">
          {entries.length === 0 ? (
            <div className="p-8 text-center text-xs text-text-secondary-light dark:text-text-secondary-dark">
              {t.historyEmpty}
            </div>
          ) : (
            entries.map((entry) => {
              const items = entry.result?.actionItems || []
              const doneCount = items.reduce(
                (acc, item, idx) => acc + (isItemChecked(entry.checkedItems, item, idx) ? 1 : 0),
                0
              )
              const cost =
                (entry.participants || 0) *
                ((entry.duration || 0) / 60) *
                (entry.hourlyRate || 0)
              const dateLabel = new Date(entry.updatedAt || entry.createdAt).toLocaleString(
                locale,
                {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                }
              )
              const isActive = entry.id === activeHistoryId

              return (
                <div
                  key={entry.id}
                  className={`group px-4 py-3 flex items-start justify-between gap-2 hover:bg-elevated-light/50 dark:hover:bg-elevated-dark/50 transition-colors ${
                    isActive ? 'bg-elevated-light/60 dark:bg-elevated-dark/60' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="text-left flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                  >
                    <div className="text-[13px] font-medium text-text-primary-light dark:text-text-primary-dark truncate">
                      {entry.title || t.untitledMeeting}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] font-mono tabular-nums text-text-secondary-light dark:text-text-secondary-dark">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" strokeWidth={1.5} />
                        {dateLabel}
                      </span>
                      <span>·</span>
                      <span>
                        {t.currency}{' '}
                        {cost.toLocaleString(locale, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })}
                      </span>
                      <span>·</span>
                      <span>
                        {doneCount}/{items.length}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    title={t.historyDeleteItem}
                    aria-label={t.historyDeleteItem}
                    className="p-1 rounded text-text-secondary-light/60 dark:text-text-secondary-dark/60 opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#EF4444] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              )
            })
          )}
        </div>

        {entries.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border-light dark:border-border-dark flex justify-end">
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11.5px] font-medium text-[#EF4444] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1 py-0.5"
            >
              {t.historyClearAll}
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
