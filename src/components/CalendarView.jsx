import { useEffect, useMemo, useState } from 'react'
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  X,
} from 'lucide-react'

import { useBoardStore } from '../store/useBoardStore'
import {
  formatDueDate,
  formatMonthYear,
  getDueState,
  getMonthGrid,
  getWeekDays,
  toISODate,
} from '../utils/dateUtils'
import { CARD_PRIORITIES, CARD_STATUSES } from '../data/seedData'

export default function CalendarView({ board, cardMatchesFilter }) {
  const lists = useBoardStore((s) => s.lists)
  const cards = useBoardStore((s) => s.cards)
  const addCard = useBoardStore((s) => s.addCard)
  const addList = useBoardStore((s) => s.addList)
  const updateCard = useBoardStore((s) => s.updateCard)
  const toggleCardComplete = useBoardStore((s) => s.toggleCardComplete)
  const setSelectedCardId = useBoardStore((s) => s.setSelectedCardId)

  const [cursorDate, setCursorDate] = useState(() => new Date())
  const [mode, setMode] = useState('month') // 'month' | 'week'
  const [previewCardId, setPreviewCardId] = useState(null)
  const [dragCardId, setDragCardId] = useState(null)
  const [dragOverIso, setDragOverIso] = useState(null)
  const [showUnscheduled, setShowUnscheduled] = useState(true)

  const [createDateIso, setCreateDateIso] = useState(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftListId, setDraftListId] = useState('')
  const [draftStatus, setDraftStatus] = useState('none')
  const [draftPriority, setDraftPriority] = useState('none')
  const [draftDescription, setDraftDescription] = useState('')

  const boardLists = useMemo(
    () => board.listIds.map((id) => lists[id]).filter(Boolean),
    [board.listIds, lists],
  )

  useEffect(() => {
    if (!createDateIso) return
    const handleEsc = (e) => {
      if (e.key === 'Escape') setCreateDateIso(null)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [createDateIso])

  const openCreateForDate = (iso) => {
    setPreviewCardId(null)
    setCreateDateIso(iso)
    setDraftTitle('')
    setDraftListId(boardLists[0]?.id || '')
    setDraftStatus('none')
    setDraftPriority('none')
    setDraftDescription('')
  }

  const handleCreateCard = (e) => {
    e.preventDefault()
    const trimmed = draftTitle.trim()
    if (!trimmed || !createDateIso) return

    let targetListId = draftListId
    if (!targetListId || !lists[targetListId]) {
      targetListId = boardLists[0]?.id || addList(board.id, 'To Do')
    }
    if (!targetListId) return

    addCard(targetListId, trimmed, {
      dueDate: createDateIso,
      status: draftStatus,
      priority: draftPriority,
      description: draftDescription.trim(),
    })
    setCreateDateIso(null)
    setDraftTitle('')
    setDraftDescription('')
  }

  const todayIso = toISODate(new Date())

  const { scheduledByDate, unscheduledCards, cardToListTitle } = useMemo(() => {
    const byDate = {}
    const unscheduled = []
    const listTitleMap = {}

    for (const lid of board.listIds) {
      const list = lists[lid]
      if (!list) continue
      for (const cid of list.cardIds) {
        const card = cards[cid]
        if (!card || !cardMatchesFilter(card)) continue
        listTitleMap[cid] = list.title
        if (card.dueDate) {
          if (!byDate[card.dueDate]) byDate[card.dueDate] = []
          byDate[card.dueDate].push(card)
        } else {
          unscheduled.push(card)
        }
      }
    }

    return {
      scheduledByDate: byDate,
      unscheduledCards: unscheduled,
      cardToListTitle: listTitleMap,
    }
  }, [board.listIds, lists, cards, cardMatchesFilter])

  const days = useMemo(() => {
    if (mode === 'week') return getWeekDays(cursorDate)
    return getMonthGrid(cursorDate.getFullYear(), cursorDate.getMonth())
  }, [cursorDate, mode])

  const shiftPeriod = (dir) => {
    const next = new Date(cursorDate)
    if (mode === 'week') {
      next.setDate(next.getDate() + dir * 7)
    } else {
      next.setMonth(next.getMonth() + dir)
    }
    setCursorDate(next)
  }

  const previewCard = previewCardId ? cards[previewCardId] : null

  return (
    <div className="flex-1 min-h-0 p-3 sm:p-4 flex flex-col">
      <div className="flex-1 min-h-0 bg-white rounded-[12px] border border-[#DCDFE4] shadow-[0_1px_2px_rgba(9,30,66,0.12)] flex flex-col overflow-hidden relative">
        {/* Calendar Header Bar (Inspired by Screenshot 2) */}
        <div className="px-4 py-3 border-b border-[#DCDFE4] flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-[#172B4D]">
              <CalendarIcon className="w-4 h-4 text-[#44546F]" />
              <span className="text-[16px] font-semibold">
                {formatMonthYear(cursorDate)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                title="Previous"
                className="w-7 h-7 rounded-[4px] bg-[#F1F2F4] hover:bg-[#DCDFE4] flex items-center justify-center text-[#172B4D] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date())}
                className="px-3 h-7 rounded-[4px] bg-[#F1F2F4] hover:bg-[#DCDFE4] text-[13px] font-medium text-[#172B4D] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                title="Next"
                className="w-7 h-7 rounded-[4px] bg-[#F1F2F4] hover:bg-[#DCDFE4] flex items-center justify-center text-[#172B4D] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#F1F2F4] p-0.5 rounded-[6px]">
              <button
                type="button"
                onClick={() => setMode('month')}
                className={`px-2.5 py-1 rounded-[4px] text-[12px] font-medium cursor-pointer ${
                  mode === 'month'
                    ? 'bg-white text-[#172B4D] shadow-xs'
                    : 'text-[#44546F] hover:text-[#172B4D]'
                }`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setMode('week')}
                className={`px-2.5 py-1 rounded-[4px] text-[12px] font-medium cursor-pointer ${
                  mode === 'week'
                    ? 'bg-white text-[#172B4D] shadow-xs'
                    : 'text-[#44546F] hover:text-[#172B4D]'
                }`}
              >
                Week
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowUnscheduled((p) => !p)}
              className={`px-2.5 py-1 rounded-[4px] border text-[12px] font-medium cursor-pointer ${
                showUnscheduled
                  ? 'bg-[#E9F2FF] border-[#388BFF] text-[#0C66E4]'
                  : 'border-[#DCDFE4] text-[#44546F] hover:bg-[#F1F2F4]'
              }`}
            >
              Unscheduled ({unscheduledCards.length})
            </button>
          </div>
        </div>

        {/* Main Calendar Body + Optional Unscheduled Sidebar */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-auto light-scroll">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-[#DCDFE4] bg-[#FAFBFC] shrink-0">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div
                  key={d}
                  className="px-2.5 py-2 text-[12px] font-semibold text-[#626F86] border-r last:border-r-0 border-[#DCDFE4]"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Day Cells */}
            <div
              className={`flex-1 grid grid-cols-7 ${
                mode === 'month' ? 'auto-rows-fr min-h-[540px]' : 'min-h-[380px]'
              }`}
            >
              {days.map((day) => {
                const dayCards = scheduledByDate[day.iso] || []
                const isToday = day.iso === todayIso
                const isDropOver = dragOverIso === day.iso

                return (
                  <div
                    key={day.iso}
                    onClick={() => openCreateForDate(day.iso)}
                    onDragOver={(e) => {
                      if (!dragCardId) return
                      e.preventDefault()
                      if (dragOverIso !== day.iso) setDragOverIso(day.iso)
                    }}
                    onDragLeave={() => {
                      if (dragOverIso === day.iso) setDragOverIso(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      const cid = e.dataTransfer.getData('text/plain') || dragCardId
                      if (cid) {
                        updateCard(cid, { dueDate: day.iso })
                      }
                      setDragCardId(null)
                      setDragOverIso(null)
                    }}
                    className={`group border-r border-b last:border-r-0 border-[#DCDFE4] p-1.5 flex flex-col gap-1 transition-colors cursor-pointer ${
                      isDropOver
                        ? 'bg-[#E9F2FF]'
                        : !day.inCurrentMonth && mode === 'month'
                          ? 'bg-[#F7F8F9] hover:bg-[#EFF1F4]'
                          : 'bg-white hover:bg-[#F7F8F9]'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`text-[12px] font-semibold inline-flex items-center justify-center ${
                          isToday
                            ? 'w-6 h-6 rounded-full bg-[#0C66E4] text-white'
                            : day.inCurrentMonth || mode === 'week'
                              ? 'text-[#172B4D]'
                              : 'text-[#8993A4]'
                        }`}
                      >
                        {day.dayNumber}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          openCreateForDate(day.iso)
                        }}
                        title={`Add card on ${formatDueDate(day.iso)}`}
                        className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-[4px] hover:bg-[#091E4214] text-[#44546F] flex items-center justify-center transition-opacity cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1 overflow-y-auto light-scroll">
                      {dayCards.map((card) => {
                        const state = getDueState(card.dueDate, card.completed)
                        const chipStyle =
                          state === 'complete'
                            ? 'bg-[#DCFFF1] border-[#BAF3DB] text-[#216E4E]'
                            : state === 'overdue'
                              ? 'bg-[#FFECEB] border-[#FFD5D2] text-[#AE2E24]'
                              : card.status === 'in_review'
                                ? 'bg-[#F3F0FF] border-[#DFD8FD] text-[#5E4DB2]'
                                : 'bg-[#E9F2FF] border-[#CCE0FF] text-[#09326C]'

                        return (
                          <div
                            key={card.id}
                            draggable
                            onDragStart={(e) => {
                              setDragCardId(card.id)
                              e.dataTransfer.setData('text/plain', card.id)
                            }}
                            onDragEnd={() => {
                              setDragCardId(null)
                              setDragOverIso(null)
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              setPreviewCardId(card.id)
                            }}
                            className={`px-2 py-1 rounded-[5px] border text-[12px] cursor-pointer hover:brightness-97 transition-all flex items-center gap-1.5 ${chipStyle}`}
                          >
                            {card.completed && (
                              <Check className="w-3 h-3 shrink-0 stroke-[2.5]" />
                            )}
                            <span
                              className={`truncate font-medium ${
                                card.completed ? 'line-through opacity-75' : ''
                              }`}
                            >
                              {card.title}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Unscheduled Cards Drawer */}
          {showUnscheduled && (
            <aside className="w-64 shrink-0 border-l border-[#DCDFE4] bg-[#FAFBFC] flex flex-col">
              <div className="px-3 py-2.5 border-b border-[#DCDFE4] flex items-center justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-wide text-[#44546F]">
                  Unscheduled ({unscheduledCards.length})
                </span>
                <span className="text-[11px] text-[#626F86]">Drag to a date</span>
              </div>
              <div className="flex-1 overflow-y-auto light-scroll p-2 space-y-1.5">
                {unscheduledCards.length === 0 ? (
                  <p className="text-[12px] text-[#626F86] p-3 text-center">
                    All visible cards have due dates.
                  </p>
                ) : (
                  unscheduledCards.map((card) => (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={(e) => {
                        setDragCardId(card.id)
                        e.dataTransfer.setData('text/plain', card.id)
                      }}
                      onDragEnd={() => {
                        setDragCardId(null)
                        setDragOverIso(null)
                      }}
                      onClick={() => setPreviewCardId(card.id)}
                      className="bg-white p-2 rounded-[6px] border border-[#DCDFE4] shadow-2xs hover:border-[#388BFF] cursor-grab active:cursor-grabbing"
                    >
                      <div className="text-[12px] font-medium text-[#172B4D] line-clamp-2">
                        {card.title}
                      </div>
                      <div className="mt-1 text-[11px] text-[#626F86]">
                        {cardToListTitle[card.id]}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Floating Card Preview Popover (Inspired by Screenshot 2) */}
        {previewCard && (
          <div className="absolute bottom-4 right-4 z-30 w-80 bg-white rounded-[10px] border border-[#DCDFE4] shadow-[0_12px_24px_rgba(9,30,66,0.22)] p-4">
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div className="flex items-start gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleCardComplete(previewCard.id)}
                  className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 cursor-pointer ${
                    previewCard.completed
                      ? 'bg-[#0C66E4] border-[#0C66E4] text-white'
                      : 'border-[#8590A2] hover:border-[#0C66E4]'
                  }`}
                >
                  {previewCard.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <h3 className="text-[14px] font-semibold text-[#172B4D] leading-5">
                  {previewCard.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCardId(null)}
                className="p-0.5 rounded hover:bg-[#F1F2F4] text-[#626F86] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-3">
              {(() => {
                const st = CARD_STATUSES.find(
                  (s) => s.id === previewCard.status && s.id !== 'none',
                )
                return st ? (
                  <span
                    className="px-2 py-0.5 rounded-[4px] text-[11px] font-bold"
                    style={{ backgroundColor: st.bg, color: st.text }}
                  >
                    {st.label}
                  </span>
                ) : null
              })()}

              {(() => {
                const pr = CARD_PRIORITIES.find(
                  (p) => p.id === previewCard.priority && p.id !== 'none',
                )
                return pr ? (
                  <span
                    className="text-[12px] font-medium flex items-center gap-1"
                    style={{ color: pr.color }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: pr.color }}
                    />
                    {pr.label}
                  </span>
                ) : null
              })()}

              <span className="text-[12px] text-[#626F86]">
                in {cardToListTitle[previewCard.id]}
              </span>
            </div>

            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-3.5 h-3.5 text-[#626F86]" />
              <input
                type="date"
                value={previewCard.dueDate || ''}
                onChange={(e) =>
                  updateCard(previewCard.id, { dueDate: e.target.value })
                }
                className="flex-1 px-2 py-1 text-[12px] rounded-[4px] border border-[#DCDFE4]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSelectedCardId(previewCard.id)
                  setPreviewCardId(null)
                }}
                className="px-3 py-1.5 rounded-[4px] bg-[#F1F2F4] hover:bg-[#DCDFE4] text-[13px] font-medium text-[#172B4D] cursor-pointer"
              >
                Open preview
              </button>
            </div>
          </div>
        )}

        {/* Create Card on Date Dialog */}
        {createDateIso && (
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setCreateDateIso(null)
            }}
          >
            <form
              onSubmit={handleCreateCard}
              className="w-full max-w-md bg-white text-[#172B4D] rounded-[10px] border border-[#DCDFE4] shadow-[0_12px_28px_rgba(9,30,66,0.28)] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#DCDFE4] flex items-center justify-between bg-[#FAFBFC]">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-[#0C66E4]" />
                  <h3 className="text-[15px] font-semibold">Add card</h3>
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#E9F2FF] text-[#0C66E4] text-[12px] font-medium">
                    {formatDueDate(createDateIso)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateDateIso(null)}
                  className="p-1 rounded hover:bg-[#091E420F] text-[#626F86] cursor-pointer"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="cal-card-title"
                    className="block text-[12px] font-semibold text-[#44546F] mb-1"
                  >
                    Card title
                  </label>
                  <input
                    id="cal-card-title"
                    type="text"
                    autoFocus
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="What needs to get done?"
                    className="w-full px-3 py-2 text-[14px] rounded-[6px] border-2 border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cal-card-list"
                      className="block text-[12px] font-semibold text-[#44546F] mb-1"
                    >
                      List
                    </label>
                    <select
                      id="cal-card-list"
                      value={draftListId}
                      onChange={(e) => setDraftListId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-[13px] rounded-[6px] border border-[#DCDFE4] bg-white focus:border-[#388BFF] focus:outline-none cursor-pointer"
                    >
                      {boardLists.length === 0 ? (
                        <option value="">To Do (new list)</option>
                      ) : (
                        boardLists.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cal-card-date"
                      className="block text-[12px] font-semibold text-[#44546F] mb-1"
                    >
                      Due date
                    </label>
                    <input
                      id="cal-card-date"
                      type="date"
                      value={createDateIso}
                      onChange={(e) => setCreateDateIso(e.target.value || createDateIso)}
                      className="w-full px-2.5 py-1.5 text-[13px] rounded-[6px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cal-card-status"
                      className="block text-[12px] font-semibold text-[#44546F] mb-1"
                    >
                      Status
                    </label>
                    <select
                      id="cal-card-status"
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-[13px] rounded-[6px] border border-[#DCDFE4] bg-white focus:border-[#388BFF] focus:outline-none cursor-pointer"
                    >
                      {CARD_STATUSES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cal-card-priority"
                      className="block text-[12px] font-semibold text-[#44546F] mb-1"
                    >
                      Priority
                    </label>
                    <select
                      id="cal-card-priority"
                      value={draftPriority}
                      onChange={(e) => setDraftPriority(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-[13px] rounded-[6px] border border-[#DCDFE4] bg-white focus:border-[#388BFF] focus:outline-none cursor-pointer"
                    >
                      {CARD_PRIORITIES.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cal-card-desc"
                    className="block text-[12px] font-semibold text-[#44546F] mb-1"
                  >
                    Description (optional)
                  </label>
                  <textarea
                    id="cal-card-desc"
                    rows={2}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    placeholder="Add details..."
                    className="w-full px-3 py-2 text-[13px] rounded-[6px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="px-4 py-3 border-t border-[#DCDFE4] bg-[#FAFBFC] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateDateIso(null)}
                  className="px-3 py-1.5 rounded-[6px] hover:bg-[#091E420F] text-[13px] font-medium text-[#44546F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!draftTitle.trim()}
                  className="px-4 py-1.5 rounded-[6px] bg-[#0C66E4] hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] text-white text-[13px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Add card
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
