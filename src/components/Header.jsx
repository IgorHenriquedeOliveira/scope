import React from 'react'
import { History, Moon, Sun } from 'lucide-react'

function ScopeMark() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-text-primary-light dark:text-text-primary-dark shrink-0"
    >
      <path
        d="M8 3.5H5a1.5 1.5 0 0 0-1.5 1.5v3M16 3.5h3A1.5 1.5 0 0 1 20.5 5v3M8 20.5H5A1.5 1.5 0 0 1 3.5 19v-3M16 20.5h3a1.5 1.5 0 0 0 1.5-1.5v-3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2.25" fill="currentColor" />
    </svg>
  )
}

export default function Header({
  lang,
  onLanguageChange,
  isDark,
  onToggleTheme,
  hasSavedKey,
  onOpenSettings,
  historyCount,
  onOpenHistory,
  t,
}) {
  return (
    <header className="h-11 border-b border-border-light dark:border-border-dark flex items-center justify-between px-4 bg-background-light dark:bg-background-dark sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-2 text-[13px]">
        <ScopeMark />
        <span className="font-semibold tracking-tight text-text-primary-light dark:text-text-primary-dark">
          {t.title}
        </span>
        <span className="hidden sm:inline text-border-light dark:text-border-dark select-none">
          /
        </span>
        <span className="hidden sm:inline text-xs text-text-secondary-light dark:text-text-secondary-dark font-normal">
          {t.subtitle}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <div
          className="flex items-center gap-0.5 mr-1 text-[11px] font-medium"
          role="group"
          aria-label="Language"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('pt')}
            className={`px-1.5 py-1 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              lang === 'pt'
                ? 'text-text-primary-light dark:text-text-primary-dark bg-elevated-light dark:bg-elevated-dark'
                : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark'
            }`}
          >
            PT
          </button>
          <span className="text-border-light dark:text-border-dark select-none">/</span>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-1.5 py-1 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              lang === 'en'
                ? 'text-text-primary-light dark:text-text-primary-dark bg-elevated-light dark:bg-elevated-dark'
                : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark'
            }`}
          >
            EN
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenHistory}
          title={t.historyTitle}
          className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-medium text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light dark:hover:bg-elevated-dark rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <History className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span className="hidden sm:inline">{t.historyLabel}</span>
          {historyCount > 0 && (
            <span className="text-[10px] font-mono tabular-nums px-1 py-0.2 rounded bg-elevated-light dark:bg-elevated-dark border border-border-light dark:border-border-dark">
              {historyCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? t.themeLightTooltip : t.themeDarkTooltip}
          aria-label={isDark ? t.themeLightTooltip : t.themeDarkTooltip}
          className="p-1.5 text-text-primary-light/70 dark:text-text-primary-dark/75 hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-elevated-light dark:hover:bg-elevated-dark rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {isDark ? (
            <Sun className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={hasSavedKey ? t.apiStatusActive : t.apiStatusDemo}
          className="ml-0.5 flex items-center gap-1.5 px-2.5 py-1 hover:bg-elevated-light dark:hover:bg-elevated-dark rounded transition-colors text-[12px] font-medium text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark border border-border-light dark:border-border-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              hasSavedKey
                ? 'bg-[#10B981]'
                : 'bg-text-secondary-light/50 dark:bg-text-secondary-dark/50'
            }`}
          />
          <span>{t.apiKeySettings}</span>
        </button>
      </div>
    </header>
  )
}
