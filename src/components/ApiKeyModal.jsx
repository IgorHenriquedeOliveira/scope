import React, { useState, useEffect, useRef } from 'react'
import { X, ExternalLink, Loader2, Check, AlertCircle } from 'lucide-react'
import { testApiKey } from '../services/processorService'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function ApiKeyModal({
  isOpen,
  apiKey,
  onApiKeyChange,
  hasSavedKey,
  onSave,
  onRemove,
  onClose,
  t,
}) {
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement
    } else {
      setTestResult(null)
      setTesting(false)
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus()
        previousFocusRef.current = null
      }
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
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR))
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

  const handleTest = async () => {
    if (!apiKey.trim() || testing) return
    setTesting(true)
    setTestResult(null)
    try {
      await testApiKey(apiKey)
      setTestResult({ ok: true, message: t.testKeySuccess })
    } catch (error) {
      let message = t.errorNetwork
      if (error.message === 'INVALID_API_KEY' || error.message === 'API_KEY_MISSING') {
        message = t.errorKey
      } else if (error.message === 'RATE_LIMIT_EXCEEDED') {
        message = t.errorRateLimit
      } else if (error.message === 'SERVICE_UNAVAILABLE') {
        message = t.errorUnavailable
      } else if (error.message === 'REQUEST_TIMEOUT') {
        message = t.errorTimeout
      }
      setTestResult({ ok: false, message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-api-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="card max-w-md w-full shadow-2xl animate-scope-in"
      >
        <div className="px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center justify-between">
          <h3
            id="scope-api-modal-title"
            className="text-[13px] font-medium text-text-primary-light dark:text-text-primary-dark"
          >
            {t.configureKey}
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

        <div className="p-5">
          <p className="text-[12.5px] text-text-secondary-light dark:text-text-secondary-dark mb-4 leading-relaxed">
            {t.keyDesc}
          </p>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="scope-api-key-input"
                className="text-[11.5px] font-medium text-text-secondary-light dark:text-text-secondary-dark block"
              >
                {t.apiKeyLabel}
              </label>
              <input
                id="scope-api-key-input"
                type="password"
                value={apiKey}
                onChange={(e) => {
                  onApiKeyChange(e.target.value)
                  if (testResult) setTestResult(null)
                }}
                placeholder="AIza..."
                autoFocus
                className="w-full px-3 py-2 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-[5px] outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40 transition-colors text-xs font-mono text-text-primary-light dark:text-text-primary-dark"
              />
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11.5px] inline-flex items-center gap-1 text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark underline underline-offset-2 pt-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>{t.getApiKeyLink}</span>
                <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
              </a>
            </div>

            {testResult && (
              <div
                className={`px-3 py-2 rounded-[5px] border text-[11.5px] font-medium flex items-start gap-2 animate-scope-in ${
                  testResult.ok
                    ? 'bg-[#10B981]/10 border-[#10B981]/25 text-[#10B981]'
                    : 'bg-[#EF4444]/10 border-[#EF4444]/25 text-[#EF4444]'
                }`}
              >
                {testResult.ok ? (
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={1.75} />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={1.75} />
                )}
                <span className="leading-snug">{testResult.message}</span>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={!apiKey.trim() || testing}
                  className="btn-secondary py-2 justify-center disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {testing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                      <span>{t.testingKey}</span>
                    </>
                  ) : (
                    <span>{t.testKey}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onSave}
                  disabled={!apiKey.trim()}
                  className="btn-primary py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {t.saveKey}
                </button>
              </div>

              {hasSavedKey && (
                <button
                  type="button"
                  onClick={onRemove}
                  className="text-xs text-[#EF4444] font-medium py-1.5 hover:bg-[#EF4444]/5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {t.removeKey}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
