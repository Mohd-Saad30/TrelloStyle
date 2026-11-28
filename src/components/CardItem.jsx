import { useState } from 'react'
import {
  AlignLeft,
  Check,
  CheckSquare,
  Clock,
  MessageSquare,
  Paperclip,
  Pencil,
} from 'lucide-react'

import { useBoardStore } from '../store/useBoardStore'
import { formatDueDate, getDueState } from '../utils/dateUtils'
import { CARD_PRIORITIES, CARD_STATUSES, LABEL_PALETTE } from '../data/seedData'

export default function CardItem({
  card,
  listId,
  boardLabels,
  isDragging = false,
  isOverlay = false,
  onStartDrag,
  consumeJustDragged,
}) {
  const showLabelText = useBoardStore((s) => s.showLabelText)
  const toggleShowLabelText = useBoardStore((s) => s.toggleShowLabelText)
  const toggleCardComplete = useBoardStore((s) => s.toggleCardComplete)
  const updateCard = useBoardStore((s) => s.updateCard)
  const setSelectedCardId = useBoardStore((s) => s.setSelectedCardId)

  const [quickEditing, setQuickEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState(card.title)

  const cardLabels = (card.labelIds || [])
    .map((id) => boardLabels.find((l) => l.id === id))
    .filter(Boolean)

  const dueState = getDueState(card.dueDate, card.completed)
  const statusObj = CARD_STATUSES.find((s) => s.id === card.status && s.id !== 'none')
  const priorityObj = CARD_PRIORITIES.find((p) => p.id === card.priority && p.id !== 'none')

  const totalChecklist = card.checklist?.length || 0
  const doneChecklist = card.checklist?.filter((c) => c.done).length || 0
  const linksCount = card.links?.length || 0
  const notesCount = card.notes?.length || 0
  const hasDescription = Boolean(card.description && card.description.trim().length > 0)

  const hasBadges =
    Boolean(card.dueDate) ||
    hasDescription ||
    totalChecklist > 0 ||
    linksCount > 0 ||
    notesCount > 0 ||
    Boolean(statusObj) ||
    Boolean(priorityObj)

  const handleCardClick = () => {
    if (quickEditing || isOverlay) return
    if (consumeJustDragged && consumeJustDragged()) return
    setSelectedCardId(card.id)
  }

  const commitQuickTitle = () => {
    const trimmed = titleDraft.trim()
    if (trimmed && trimmed !== card.title) {
      updateCard(card.id, { title: trimmed })
    } else {
      setTitleDraft(card.title)
    }
    setQuickEditing(false)
  }

  const dueClasses =
    dueState === 'complete'
      ? 'bg-[#DCFFF1] text-[#216E4E] px-1.5 py-0.5 rounded-[4px]'
      : dueState === 'overdue'
        ? 'bg-[#FFECEB] text-[#AE2E24] px-1.5 py-0.5 rounded-[4px]'
        : dueState === 'dueSoon'
          ? 'bg-[#FFF7D6] text-[#7F5F01] px-1.5 py-0.5 rounded-[4px]'
          : 'text-[#44546F]'

  return (
    <div
      data-card-id={isOverlay ? undefined : card.id}
      onPointerDown={(e) => {
        if (!quickEditing && onStartDrag) {
          onStartDrag(e, { cardId: card.id, sourceListId: listId })
        }
      }}
      onClick={handleCardClick}
      className={`group relative bg-white rounded-[8px] transition-shadow select-none ${
        isOverlay
          ? 'shadow-[0_12px_24px_-4px_rgba(9,30,66,0.28),0_0_1px_rgba(9,30,66,0.31)] rotate-[2.5deg] cursor-grabbing ring-2 ring-[#388BFF]'
          : isDragging
            ? 'opacity-0 pointer-events-none'
            : 'shadow-[0_1px_1px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] hover:ring-2 hover:ring-[#388BFF] cursor-pointer'
      }`}
    >
      {/* Optional Top Cover Strip */}
      {card.coverColor && (
        <div
          className="h-2.5 rounded-t-[8px]"
          style={{ backgroundColor: card.coverColor }}
        />
      )}

      <div className="px-3 py-2">
        {/* Labels */}
        {cardLabels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1.5">
            {cardLabels.map((lbl) => {
              const palette =
                LABEL_PALETTE.find((p) => p.id === lbl.colorId) || LABEL_PALETTE[0]
              return showLabelText ? (
                <button
                  key={lbl.id}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleShowLabelText()
                  }}
                  title="Click to collapse label names"
                  className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold leading-4 cursor-pointer transition-opacity hover:opacity-85"
                  style={{ backgroundColor: palette.bg, color: palette.text }}
                >
                  {lbl.name || palette.defaultName}
                </button>
              ) : (
                <button
                  key={lbl.id}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleShowLabelText()
                  }}
                  title={lbl.name || palette.defaultName}
                  className="w-10 h-2 rounded-full cursor-pointer transition-opacity hover:opacity-85"
                  style={{ backgroundColor: palette.strong }}
                />
              )
            })}
          </div>
        )}

        {/* Title Row with Quick Complete Circle + Quick Edit Pencil */}
        <div className="flex items-start gap-2">
          <button
            type="button"
            data-no-drag="true"
            onClick={(e) => {
              e.stopPropagation()
              toggleCardComplete(card.id)
            }}
            title={card.completed ? 'Mark incomplete' : 'Mark complete'}
            className={`mt-0.5 shrink-0 w-4 h-4 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
              card.completed
                ? 'bg-[#1F845A] border-[#1F845A] text-white opacity-100'
                : 'border-[#8590A2] text-transparent opacity-0 group-hover:opacity-100 hover:border-[#1F845A]'
            }`}
          >
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </button>

          {quickEditing ? (
            <textarea
              data-no-drag="true"
              autoFocus
              rows={2}
              value={titleDraft}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitQuickTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  commitQuickTitle()
                }
                if (e.key === 'Escape') {
                  setTitleDraft(card.title)
                  setQuickEditing(false)
                }
              }}
              className="w-full text-[14px] leading-[20px] text-[#172B4D] bg-white rounded-[4px] border border-[#388BFF] px-1.5 py-0.5 focus:outline-none resize-none"
            />
          ) : (
            <p
              className={`flex-1 min-w-0 text-[14px] leading-[20px] break-words pr-5 transition-colors ${
                card.completed ? 'text-[#626F86] line-through' : 'text-[#172B4D]'
              }`}
            >
              {card.title}
            </p>
          )}
        </div>

        {/* Hover Quick-Edit Button */}
        {!quickEditing && !isOverlay && (
          <button
            type="button"
            data-no-drag="true"
            onClick={(e) => {
              e.stopPropagation()
              setTitleDraft(card.title)
              setQuickEditing(true)
            }}
            title="Edit card title"
            className="absolute top-1.5 right-1.5 p-1 rounded-[4px] bg-white/95 text-[#44546F] hover:bg-[#F1F2F4] hover:text-[#172B4D] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Metadata Badges Row */}
        {hasBadges && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] text-[#44546F]">
            {statusObj && (
              <span
                className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold tracking-wide"
                style={{ backgroundColor: statusObj.bg, color: statusObj.text }}
              >
                {statusObj.label}
              </span>
            )}

            {priorityObj && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ color: priorityObj.color }}
                title={`Priority: ${priorityObj.label}`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: priorityObj.color }}
                />
                {priorityObj.label}
              </span>
            )}

            {card.dueDate && (
              <span
                className={`inline-flex items-center gap-1 text-[12px] font-medium ${dueClasses}`}
                title="Due date"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatDueDate(card.dueDate)}</span>
              </span>
            )}

            {hasDescription && (
              <span
                className="inline-flex items-center text-[#44546F]"
                title="This card has a description"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </span>
            )}

            {linksCount > 0 && (
              <span
                className="inline-flex items-center gap-1 text-[#44546F]"
                title="Attachments"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>{linksCount}</span>
              </span>
            )}

            {notesCount > 0 && (
              <span
                className="inline-flex items-center gap-1 text-[#44546F]"
                title="Notes"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{notesCount}</span>
              </span>
            )}

            {totalChecklist > 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[12px] ${
                  doneChecklist === totalChecklist
                    ? 'bg-[#DCFFF1] text-[#216E4E] px-1.5 py-0.5 rounded-[4px] font-medium'
                    : 'text-[#44546F]'
                }`}
                title="Checklist items"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>
                  {doneChecklist}/{totalChecklist}
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
