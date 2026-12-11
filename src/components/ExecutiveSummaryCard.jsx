import React, { useState, useRef, useEffect } from 'react'
import { Copy, Check } from 'lucide-react'

export default function ExecutiveSummaryCard({
  items,
  copiedType,
  onCopyEmail,
  onUpdateSummaryItem,
  t,
}) {
  const [editingIndex, setEditingIndex] = useState(null)
  const [draftValue, setDraftValue] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (editingIndex !== null && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingIndex])

  const commitEdit = () => {
    if (editingIndex === null) return
    const trimmed = draftValue.trim()
    if (trimmed && onUpdateSummaryItem) {
      onUpdateSummaryItem(editingIndex, trimmed)
    }
    setEditingIndex(null)
    setDraftValue('')
  }

  return (
    <div className="card">
      <div className="px-4 py-1.5 border-b border-border-light dark:border-border-dark flex items-center justify-between">
        <h3 className="text-[12px] font-medium text-text-primary-light dark:text-text-primary-dark">
          {t.executiveBrief}
        </h3>
        <button
          type="button"
          onClick={onCopyEmail}
          className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {copiedType === 'email' ? (
            <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={1.75} />
          ) : (
            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
          <span className={copiedType === 'email' ? 'text-[#10B981]' : ''}>
            {copiedType === 'email' ? t.copied : t.copyEmail}
          </span>
        </button>
      </div>
      <div className="px-4 py-2.5">
        <ul className="space-y-1">
          {items.map((item, i) => (
            <li
              key={i}
              className="flex items-start gap-2.5 text-[13px] leading-relaxed text-text-primary-light dark:text-text-primary-dark"
            >
              <span className="text-text-secondary-light dark:text-text-secondary-dark select-none font-mono text-xs mt-[2px]">
                —
              </span>
              {editingIndex === i ? (
                <input
                  ref={inputRef}
                  type="text"
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitEdit()
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      setEditingIndex(null)
                      setDraftValue('')
                    }
                  }}
                  className="flex-1 px-2 py-0.5 text-[13px] rounded border border-accent bg-background-light dark:bg-background-dark outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIndex(i)
                    setDraftValue(item)
                  }}
                  title={t.editTaskHint}
                  className="text-left flex-1 rounded px-1.5 py-0.5 -mx-1.5 -my-0.5 hover:bg-elevated-light/60 dark:hover:bg-elevated-dark/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {item}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
