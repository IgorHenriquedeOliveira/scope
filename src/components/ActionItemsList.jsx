import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Check, Copy, Calendar, Plus, Trash2 } from 'lucide-react'
import {
  isItemChecked,
  isMissingDeadline,
  isUnassignedOwner,
  normalizePriorityKey,
} from '../utils/telemetry'

const UNASSIGNED_FILTER_KEY = '__unassigned__'

export default function ActionItemsList({
  items,
  checkedItems,
  telemetry,
  copiedType,
  activeOwnerFilter,
  onOwnerFilterChange,
  onToggleCheck,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  onCopyChecklist,
  onExportCalendar,
  t,
}) {
  const [editingCell, setEditingCell] = useState(null)
  const [draftValue, setDraftValue] = useState('')
  const inputRef = useRef(null)
  const prevLengthRef = useRef(items.length)

  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingCell])

  useEffect(() => {
    if (items.length > prevLengthRef.current) {
      const lastItem = items[items.length - 1]
      if (lastItem) {
        setEditingCell({ id: lastItem.id, field: 'task' })
        setDraftValue(lastItem.task || '')
      }
    }
    prevLengthRef.current = items.length
  }, [items])

  const ownerGroups = useMemo(() => {
    const map = new Map()
    let unassignedCount = 0

    items.forEach((item) => {
      if (isUnassignedOwner(item.owner)) {
        unassignedCount += 1
      } else {
        const ownerName = item.owner.trim()
        map.set(ownerName, (map.get(ownerName) || 0) + 1)
      }
    })

    const groups = []
    if (unassignedCount > 0) {
      groups.push({ key: UNASSIGNED_FILTER_KEY, label: t.unassigned, count: unassignedCount, isUnassigned: true })
    }
    map.forEach((count, name) => {
      groups.push({ key: name, label: name, count, isUnassigned: false })
    })
    return groups
  }, [items, t.unassigned])

  // Reset filter automatically if selected owner no longer exists
  useEffect(() => {
    if (
      activeOwnerFilter &&
      !ownerGroups.some((g) => g.key === activeOwnerFilter)
    ) {
      onOwnerFilterChange(null)
    }
  }, [activeOwnerFilter, ownerGroups, onOwnerFilterChange])

  const filteredItems = useMemo(() => {
    if (!activeOwnerFilter) return items
    if (activeOwnerFilter === UNASSIGNED_FILTER_KEY) {
      return items.filter((item) => isUnassignedOwner(item.owner))
    }
    return items.filter((item) => (item.owner || '').trim() === activeOwnerFilter)
  }, [items, activeOwnerFilter])

  const activeFilterLabel = useMemo(() => {
    if (!activeOwnerFilter) return null
    const found = ownerGroups.find((g) => g.key === activeOwnerFilter)
    return found ? found.label : null
  }, [activeOwnerFilter, ownerGroups])

  const startEdit = (itemId, field, currentValue) => {
    setEditingCell({ id: itemId, field })
    setDraftValue(currentValue)
  }

  const commitEdit = (overrideValue) => {
    if (!editingCell) return
    const { id, field } = editingCell
    const rawVal = typeof overrideValue === 'string' ? overrideValue : draftValue
    const trimmed = rawVal.trim()

    if (field === 'task') {
      if (trimmed) {
        onUpdateItem(id, 'task', trimmed)
      }
    } else if (field === 'owner') {
      onUpdateItem(id, 'owner', trimmed || t.unassigned)
    } else if (field === 'deadline') {
      onUpdateItem(id, 'deadline', trimmed || t.noDeadline)
    }

    setEditingCell(null)
    setDraftValue('')
  }

  const cancelEdit = () => {
    setEditingCell(null)
    setDraftValue('')
  }

  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commitEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      cancelEdit()
    }
  }

  const cyclePriority = (itemId, currentPriority) => {
    const key = normalizePriorityKey(currentPriority)
    const nextPriority =
      key === 'normal' ? t.priorityMedium : key === 'medium' ? t.priorityHigh : t.priorityNormal
    onUpdateItem(itemId, 'priority', nextPriority)
  }

  const hasPendingItems = filteredItems.some((item, idx) => !isItemChecked(checkedItems, item, idx))
  const deadlinePresets = [t.deadlinePresetToday, t.deadlinePresetTomorrow, t.deadlinePresetWeek]

  return (
    <div className="card">
      {/* Header */}
      <div className="px-4 py-1.5 border-b border-border-light dark:border-border-dark flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[12px] font-medium text-text-primary-light dark:text-text-primary-dark">
            {t.actionItems}
          </h3>
          {telemetry && (
            <span className="text-[11px] font-mono tabular-nums text-text-secondary-light dark:text-text-secondary-dark">
              {telemetry.completedCount}/{telemetry.totalAction}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportCalendar}
            disabled={!hasPendingItems}
            title={hasPendingItems ? t.exportCalendarTooltip : t.noPendingCalendarTasks}
            className="btn-secondary disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.exportCalendar}</span>
          </button>

          <button
            type="button"
            onClick={() => onCopyChecklist(filteredItems, activeFilterLabel)}
            disabled={filteredItems.length === 0}
            className="btn-secondary disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {copiedType === 'checklist' ? (
              <Check className="w-3.5 h-3.5 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span className={copiedType === 'checklist' ? 'text-[#10B981]' : ''}>
              {copiedType === 'checklist'
                ? t.copied
                : activeFilterLabel
                ? `${t.copyFilteredChecklist} ${activeFilterLabel}`
                : t.copyChecklist}
            </span>
          </button>
        </div>
      </div>

      {/* Owner Filter Strip */}
      {items.length > 0 && ownerGroups.length > 0 && (
        <div className="px-4 py-1.5 border-b border-border-light dark:border-border-dark flex flex-wrap items-center gap-1 bg-background-light/30 dark:bg-background-dark/20">
          <button
            type="button"
            onClick={() => onOwnerFilterChange(null)}
            className={`px-2 py-0.5 text-[11px] rounded transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              activeOwnerFilter === null
                ? 'bg-elevated-light dark:bg-elevated-dark text-text-primary-light dark:text-text-primary-dark border border-border-light dark:border-border-dark'
                : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark border border-transparent'
            }`}
          >
            {t.filterAll} <span className="font-mono opacity-75">{items.length}</span>
          </button>

          {ownerGroups.map((group) => {
            const isActive = activeOwnerFilter === group.key
            return (
              <button
                key={group.key}
                type="button"
                onClick={() => onOwnerFilterChange(isActive ? null : group.key)}
                className={`px-2 py-0.5 text-[11px] rounded transition-colors font-medium inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive
                    ? 'bg-elevated-light dark:bg-elevated-dark text-text-primary-light dark:text-text-primary-dark border border-border-light dark:border-border-dark'
                    : group.isUnassigned
                    ? 'text-[#EF4444]/85 hover:text-[#EF4444] hover:bg-[#EF4444]/10 border border-transparent'
                    : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark border border-transparent'
                }`}
              >
                <span>{group.label}</span>
                <span className="font-mono opacity-75">{group.count}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] border-collapse">
          <thead>
            <tr className="bg-background-light/50 dark:bg-background-dark/30 text-text-secondary-light dark:text-text-secondary-dark text-[11px] font-medium border-b border-border-light dark:border-border-dark">
              <th className="px-4 py-1.5 w-9"></th>
              <th className="px-3 py-1.5 font-medium">{t.task}</th>
              <th className="px-3 py-1.5 font-medium">{t.owner}</th>
              <th className="px-3 py-1.5 font-medium">{t.deadline}</th>
              <th className="px-3 py-1.5 font-medium">{t.priority}</th>
              <th className="px-3 py-1.5 w-9 text-right">
                <span className="sr-only">{t.actionsCol}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light dark:divide-border-dark">
            {filteredItems.map((item, idx) => {
              const unassigned = isUnassignedOwner(item.owner)
              const noDeadline = isMissingDeadline(item.deadline)
              const priorityKey = normalizePriorityKey(item.priority)
              const priorityLabel =
                priorityKey === 'high'
                  ? t.priorityHigh
                  : priorityKey === 'medium'
                  ? t.priorityMedium
                  : t.priorityNormal
              const isChecked = isItemChecked(checkedItems, item, idx)

              const isEditingTask = editingCell?.id === item.id && editingCell?.field === 'task'
              const isEditingOwner = editingCell?.id === item.id && editingCell?.field === 'owner'
              const isEditingDeadline =
                editingCell?.id === item.id && editingCell?.field === 'deadline'

              return (
                <tr
                  key={item.id || idx}
                  className={`group hover:bg-elevated-light/40 dark:hover:bg-elevated-dark/40 transition-colors ${
                    isChecked ? 'opacity-75' : ''
                  }`}
                >
                  <td className="px-4 py-1.5 align-middle">
                    <button
                      type="button"
                      onClick={() => onToggleCheck(item.id)}
                      aria-label={t.markTask}
                      aria-pressed={isChecked}
                      className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isChecked
                          ? 'bg-[#10B981] border-[#10B981]'
                          : 'border-text-secondary-light/40 dark:border-text-secondary-dark/40 hover:border-text-primary-light dark:hover:border-text-primary-dark'
                      }`}
                    >
                      {isChecked && <Check className="w-2.5 h-2.5 text-white" strokeWidth={2.75} />}
                    </button>
                  </td>

                  {/* Task */}
                  <td className="px-3 py-1.5 font-normal leading-snug min-w-[200px]">
                    {isEditingTask ? (
                      <input
                        ref={inputRef}
                        type="text"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        onBlur={() => commitEdit()}
                        onKeyDown={handleEditKeyDown}
                        placeholder={t.newTaskPlaceholder}
                        className="w-full px-2 py-0.5 text-[13px] rounded border border-accent bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item.id, 'task', item.task)}
                        title={t.editTaskHint}
                        className={`text-left w-full rounded px-1.5 py-0.5 -mx-1.5 hover:bg-elevated-light dark:hover:bg-elevated-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isChecked
                            ? 'line-through text-text-secondary-light dark:text-text-secondary-dark'
                            : 'text-text-primary-light dark:text-text-primary-dark'
                        }`}
                      >
                        {item.task || t.newTaskPlaceholder}
                      </button>
                    )}
                  </td>

                  {/* Owner */}
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    {isEditingOwner ? (
                      <input
                        ref={inputRef}
                        type="text"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        onBlur={() => commitEdit()}
                        onKeyDown={handleEditKeyDown}
                        placeholder={t.unassigned}
                        className="w-32 px-2 py-0.5 text-[12px] rounded border border-accent bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item.id, 'owner', unassigned ? '' : item.owner)}
                        title={t.editTaskHint}
                        className={`text-[12px] px-1.5 py-0.5 -mx-1.5 rounded hover:bg-elevated-light dark:hover:bg-elevated-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          unassigned
                            ? 'text-[#EF4444] font-medium'
                            : 'text-text-secondary-light dark:text-text-secondary-dark'
                        }`}
                      >
                        {unassigned ? t.unassigned : item.owner}
                      </button>
                    )}
                  </td>

                  {/* Deadline + Quick Presets */}
                  <td className="px-3 py-1.5 font-mono text-[11.5px] whitespace-nowrap relative">
                    {isEditingDeadline ? (
                      <div className="flex flex-col gap-1">
                        <input
                          ref={inputRef}
                          type="text"
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          onBlur={() => commitEdit()}
                          onKeyDown={handleEditKeyDown}
                          placeholder={t.noDeadline}
                          className="w-28 px-2 py-0.5 text-[11.5px] font-mono rounded border border-accent bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark outline-none"
                        />
                        <div className="flex items-center gap-1">
                          {deadlinePresets.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                commitEdit(preset)
                              }}
                              className="px-1.5 py-0.5 text-[10px] font-sans rounded bg-elevated-light dark:bg-elevated-dark border border-border-light dark:border-border-dark text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark transition-colors"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          startEdit(item.id, 'deadline', noDeadline ? '' : item.deadline)
                        }
                        title={t.editTaskHint}
                        className={`px-1.5 py-0.5 -mx-1.5 rounded hover:bg-elevated-light dark:hover:bg-elevated-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          noDeadline
                            ? 'text-[#F59E0B]'
                            : 'text-text-secondary-light dark:text-text-secondary-dark'
                        }`}
                      >
                        {noDeadline ? t.noDeadline : item.deadline}
                      </button>
                    )}
                  </td>

                  {/* Priority */}
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => cyclePriority(item.id, item.priority)}
                      title={t.editTaskHint}
                      className="inline-flex items-center gap-1.5 px-1.5 py-0.5 -mx-1.5 rounded hover:bg-elevated-light dark:hover:bg-elevated-dark text-[11.5px] font-medium text-text-secondary-light dark:text-text-secondary-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          priorityKey === 'high'
                            ? 'bg-[#EF4444]'
                            : priorityKey === 'medium'
                            ? 'bg-[#F59E0B]'
                            : 'bg-text-secondary-light/50 dark:bg-text-secondary-dark/50'
                        }`}
                      />
                      <span
                        className={
                          priorityKey === 'high'
                            ? 'text-text-primary-light dark:text-text-primary-dark'
                            : ''
                        }
                      >
                        {priorityLabel}
                      </span>
                    </button>
                  </td>

                  {/* Remove Row */}
                  <td className="px-3 py-1.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={t.removeTask}
                      title={t.removeTask}
                      className="p-1 rounded text-text-secondary-light/60 dark:text-text-secondary-dark/60 opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#EF4444] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Add Manual Task Row */}
      <div className="px-4 py-1.5 border-t border-border-light dark:border-border-dark bg-background-light/30 dark:bg-background-dark/20">
        <button
          type="button"
          onClick={onAddItem}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark transition-colors py-0.5 px-1 -mx-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>{t.addTask}</span>
        </button>
      </div>
    </div>
  )
}
