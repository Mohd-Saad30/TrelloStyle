import { useEffect, useRef, useState } from 'react'
import {
  AlignLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Link2,
  MessageSquare,
  Palette,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react'

import { useBoardStore } from '../store/useBoardStore'
import { formatDueDate, formatTimestamp, getDueState } from '../utils/dateUtils'
import { CARD_PRIORITIES, CARD_STATUSES, COVER_COLORS, LABEL_PALETTE } from '../data/seedData'

export default function CardModal({ card, list, board }) {
  const lists = useBoardStore((s) => s.lists)
  const setSelectedCardId = useBoardStore((s) => s.setSelectedCardId)
  const updateCard = useBoardStore((s) => s.updateCard)
  const toggleCardComplete = useBoardStore((s) => s.toggleCardComplete)
  const toggleCardLabel = useBoardStore((s) => s.toggleCardLabel)
  const updateBoardLabel = useBoardStore((s) => s.updateBoardLabel)
  const addBoardLabel = useBoardStore((s) => s.addBoardLabel)
  const moveCard = useBoardStore((s) => s.moveCard)
  const duplicateCard = useBoardStore((s) => s.duplicateCard)
  const deleteCard = useBoardStore((s) => s.deleteCard)

  const addChecklistItem = useBoardStore((s) => s.addChecklistItem)
  const toggleChecklistItem = useBoardStore((s) => s.toggleChecklistItem)
  const removeChecklistItem = useBoardStore((s) => s.removeChecklistItem)
  const addCardLink = useBoardStore((s) => s.addCardLink)
  const removeCardLink = useBoardStore((s) => s.removeCardLink)
  const addCardNote = useBoardStore((s) => s.addCardNote)
  const removeCardNote = useBoardStore((s) => s.removeCardNote)

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(card.title)
  const [editingDesc, setEditingDesc] = useState(false)
  const [descDraft, setDescDraft] = useState(card.description || '')

  const [newCheckText, setNewCheckText] = useState('')
  const [addingCheck, setAddingCheck] = useState(false)
  const [linkTitle, setLinkTitle] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [addingLink, setAddingLink] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')

  const [activePopover, setActivePopover] = useState(null) // 'labels' | 'cover' | 'move' | 'delete' | null
  const [editingLabelId, setEditingLabelId] = useState(null)
  const [editingLabelName, setEditingLabelName] = useState('')
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState('blue')

  const [moveTargetListId, setMoveTargetListId] = useState(list.id)
  const [moveTargetIndex, setMoveTargetIndex] = useState(() =>
    Math.max(0, list.cardIds.indexOf(card.id)),
  )

  const dueInputRef = useRef(null)
  const checkInputRef = useRef(null)

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (activePopover) {
          setActivePopover(null)
        } else if (!editingTitle && !editingDesc) {
          setSelectedCardId(null)
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [activePopover, editingTitle, editingDesc, setSelectedCardId])

  const boardLists = board.listIds.map((id) => lists[id]).filter(Boolean)
  const cardLabels = (card.labelIds || [])
    .map((id) => board.labels.find((l) => l.id === id))
    .filter(Boolean)

  const totalCheck = card.checklist?.length || 0
  const doneCheck = card.checklist?.filter((c) => c.done).length || 0
  const checkPct = totalCheck > 0 ? Math.round((doneCheck / totalCheck) * 100) : 0

  const dueState = getDueState(card.dueDate, card.completed)

  const commitTitle = () => {
    const trimmed = titleDraft.trim()
    if (trimmed && trimmed !== card.title) {
      updateCard(card.id, { title: trimmed })
    } else {
      setTitleDraft(card.title)
    }
    setEditingTitle(false)
  }

  const commitDesc = () => {
    updateCard(card.id, { description: descDraft })
    setEditingDesc(false)
  }

  const handleAddChecklist = (e) => {
    e.preventDefault()
    if (!newCheckText.trim()) return
    addChecklistItem(card.id, newCheckText)
    setNewCheckText('')
    requestAnimationFrame(() => checkInputRef.current?.focus())
  }

  const handleAddLink = (e) => {
    e.preventDefault()
    if (!linkUrl.trim()) return
    addCardLink(card.id, { title: linkTitle, url: linkUrl })
    setLinkTitle('')
    setLinkUrl('')
    setAddingLink(false)
  }

  const handleAddNote = (e) => {
    e.preventDefault()
    if (!noteDraft.trim()) return
    addCardNote(card.id, noteDraft)
    setNoteDraft('')
  }

  const handleMoveSubmit = (e) => {
    e.preventDefault()
    moveCard({
      cardId: card.id,
      sourceListId: list.id,
      targetListId: moveTargetListId,
      targetIndex: Number(moveTargetIndex),
    })
    setActivePopover(null)
  }

  const selectedMoveList = lists[moveTargetListId]
  const maxMovePositions = selectedMoveList
    ? moveTargetListId === list.id
      ? Math.max(1, selectedMoveList.cardIds.length)
      : selectedMoveList.cardIds.length + 1
    : 1

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-start justify-center overflow-y-auto px-3 py-8 sm:py-12"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setSelectedCardId(null)
      }}
    >
      <div className="w-full max-w-[768px] bg-[#F1F2F4] text-[#172B4D] rounded-[12px] shadow-[0_12px_32px_rgba(9,30,66,0.35)] overflow-hidden relative">
        {/* Optional Cover Banner */}
        {card.coverColor && (
          <div
            className="h-24 w-full relative"
            style={{ backgroundColor: card.coverColor }}
          >
            <button
              type="button"
              onClick={() => updateCard(card.id, { coverColor: '' })}
              className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-[4px] bg-black/35 hover:bg-black/50 text-white text-[12px] font-medium cursor-pointer"
            >
              Remove cover
            </button>
          </div>
        )}

        {/* Close Button */}
        <button
          type="button"
          onClick={() => setSelectedCardId(null)}
          title="Close (Esc)"
          className={`absolute top-3 right-3 p-1.5 rounded-full transition-colors cursor-pointer z-10 ${
            card.coverColor
              ? 'bg-black/30 hover:bg-black/45 text-white'
              : 'hover:bg-[#091E420F] text-[#44546F]'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-5 sm:p-6">
          {/* Header: Complete Toggle + Editable Title + List Info */}
          <div className="flex items-start gap-3 pr-9 mb-5">
            <button
              type="button"
              onClick={() => toggleCardComplete(card.id)}
              title={card.completed ? 'Mark incomplete' : 'Mark complete'}
              className={`mt-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                card.completed
                  ? 'bg-[#1F845A] border-[#1F845A] text-white'
                  : 'border-[#8590A2] hover:border-[#1F845A] bg-white'
              }`}
            >
              {card.completed && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            <div className="flex-1 min-w-0">
              {editingTitle ? (
                <input
                  type="text"
                  autoFocus
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTitle()
                    if (e.key === 'Escape') {
                      setTitleDraft(card.title)
                      setEditingTitle(false)
                    }
                  }}
                  className="w-full px-2 py-1 text-[20px] font-semibold bg-white rounded-[4px] border-2 border-[#388BFF] focus:outline-none"
                />
              ) : (
                <h2
                  onClick={() => {
                    setTitleDraft(card.title)
                    setEditingTitle(true)
                  }}
                  title="Click to edit title"
                  className={`text-[20px] leading-[26px] font-semibold cursor-pointer rounded-[4px] px-1 -mx-1 hover:bg-[#091E420F] ${
                    card.completed ? 'line-through text-[#626F86]' : 'text-[#172B4D]'
                  }`}
                >
                  {card.title}
                </h2>
              )}

              <div className="mt-1 text-[13px] text-[#44546F] flex flex-wrap items-center gap-1.5">
                <span>in list</span>
                <button
                  type="button"
                  onClick={() => {
                    setMoveTargetListId(list.id)
                    setMoveTargetIndex(Math.max(0, list.cardIds.indexOf(card.id)))
                    setActivePopover(activePopover === 'move' ? null : 'move')
                  }}
                  className="underline font-medium text-[#172B4D] hover:text-[#0C66E4] cursor-pointer"
                >
                  {list.title}
                </button>
              </div>
            </div>
          </div>

          {/* Two-Column Body */}
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left Main Content */}
            <div className="flex-1 min-w-0 space-y-6">
              {/* Compact Metadata Row: Labels, Status, Priority, Due Date */}
              <div className="flex flex-wrap gap-5 items-start">
                {/* Labels */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                    Labels
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cardLabels.map((lbl) => {
                      const pal =
                        LABEL_PALETTE.find((p) => p.id === lbl.colorId) || LABEL_PALETTE[0]
                      return (
                        <button
                          key={lbl.id}
                          type="button"
                          onClick={() =>
                            setActivePopover(activePopover === 'labels' ? null : 'labels')
                          }
                          className="px-2.5 py-1 rounded-[4px] text-[12px] font-semibold cursor-pointer hover:opacity-85"
                          style={{ backgroundColor: pal.bg, color: pal.text }}
                        >
                          {lbl.name || pal.defaultName}
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        setActivePopover(activePopover === 'labels' ? null : 'labels')
                      }
                      title="Edit labels"
                      className="w-7 h-7 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] flex items-center justify-center text-[#44546F] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Status */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                    Status
                  </div>
                  <select
                    value={card.status || 'none'}
                    onChange={(e) => updateCard(card.id, { status: e.target.value })}
                    className="px-2.5 py-1 text-[12px] font-semibold rounded-[4px] bg-white border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none cursor-pointer"
                  >
                    {CARD_STATUSES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                    Priority
                  </div>
                  <select
                    value={card.priority || 'none'}
                    onChange={(e) => updateCard(card.id, { priority: e.target.value })}
                    className="px-2.5 py-1 text-[12px] font-semibold rounded-[4px] bg-white border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none cursor-pointer"
                  >
                    {CARD_PRIORITIES.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Due Date */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                    Due date
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={dueInputRef}
                      type="date"
                      value={card.dueDate || ''}
                      onChange={(e) => updateCard(card.id, { dueDate: e.target.value })}
                      className="px-2 py-1 text-[12px] rounded-[4px] bg-white border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none cursor-pointer"
                    />
                    {card.dueDate && (
                      <>
                        <span
                          className={`px-2 py-1 rounded-[4px] text-[11px] font-semibold ${
                            dueState === 'complete'
                              ? 'bg-[#DCFFF1] text-[#216E4E]'
                              : dueState === 'overdue'
                                ? 'bg-[#FFECEB] text-[#AE2E24]'
                                : dueState === 'dueSoon'
                                  ? 'bg-[#FFF7D6] text-[#7F5F01]'
                                  : 'bg-[#091E420F] text-[#44546F]'
                          }`}
                        >
                          {dueState === 'complete'
                            ? 'Complete'
                            : dueState === 'overdue'
                              ? 'Overdue'
                              : dueState === 'dueSoon'
                                ? 'Due soon'
                                : formatDueDate(card.dueDate)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCard(card.id, { dueDate: '' })}
                          title="Clear due date"
                          className="p-1 rounded hover:bg-[#091E420F] text-[#626F86] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-[#172B4D]">
                    <AlignLeft className="w-4 h-4 text-[#44546F]" />
                    <span>Description</span>
                  </div>
                  {!editingDesc && card.description && (
                    <button
                      type="button"
                      onClick={() => {
                        setDescDraft(card.description || '')
                        setEditingDesc(true)
                      }}
                      className="px-2.5 py-1 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {editingDesc ? (
                  <div>
                    <textarea
                      autoFocus
                      rows={5}
                      value={descDraft}
                      onChange={(e) => setDescDraft(e.target.value)}
                      placeholder="Add a more detailed description..."
                      className="w-full p-3 text-[14px] leading-5 bg-white rounded-[6px] border-2 border-[#388BFF] focus:outline-none resize-y"
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={commitDesc}
                        className="px-3.5 py-1.5 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] text-white text-[13px] font-medium cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDescDraft(card.description || '')
                          setEditingDesc(false)
                        }}
                        className="px-3 py-1.5 rounded-[4px] hover:bg-[#091E420F] text-[13px] font-medium cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      setDescDraft(card.description || '')
                      setEditingDesc(true)
                    }}
                    className={`rounded-[6px] text-[14px] leading-5 cursor-pointer transition-colors ${
                      card.description
                        ? 'py-1.5 px-2 -mx-2 hover:bg-[#091E420A] whitespace-pre-wrap text-[#172B4D]'
                        : 'p-3 bg-[#091E420F] hover:bg-[#091E421A] text-[#44546F] font-medium min-h-14'
                    }`}
                  >
                    {card.description || 'Add a more detailed description...'}
                  </div>
                )}
              </div>

              {/* Checklist */}
              {(totalCheck > 0 || addingCheck) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-[#172B4D]">
                      <CheckSquare className="w-4 h-4 text-[#44546F]" />
                      <span>Checklist</span>
                    </div>
                    <span className="text-[12px] font-medium text-[#44546F]">
                      {doneCheck}/{totalCheck} ({checkPct}%)
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-[#091E4214] overflow-hidden mb-3">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${checkPct}%`,
                        backgroundColor: checkPct === 100 ? '#1F845A' : '#0C66E4',
                      }}
                    />
                  </div>

                  <div className="space-y-1.5 mb-2">
                    {(card.checklist || []).map((item) => (
                      <div
                        key={item.id}
                        className="group flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] hover:bg-[#091E420A]"
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => toggleChecklistItem(card.id, item.id)}
                          className="w-4 h-4 accent-[#0C66E4] rounded cursor-pointer"
                        />
                        <span
                          className={`flex-1 text-[14px] ${
                            item.done ? 'line-through text-[#626F86]' : 'text-[#172B4D]'
                          }`}
                        >
                          {item.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeChecklistItem(card.id, item.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[#091E4214] text-[#626F86] cursor-pointer"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {addingCheck ? (
                    <form onSubmit={handleAddChecklist} className="space-y-2">
                      <input
                        ref={checkInputRef}
                        type="text"
                        autoFocus
                        value={newCheckText}
                        onChange={(e) => setNewCheckText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setAddingCheck(false)
                            setNewCheckText('')
                          }
                        }}
                        placeholder="Add an item..."
                        className="w-full px-3 py-1.5 text-[14px] bg-white rounded-[4px] border-2 border-[#388BFF] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={!newCheckText.trim()}
                          className="px-3 py-1 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] text-white text-[13px] font-medium cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingCheck(false)
                            setNewCheckText('')
                          }}
                          className="px-2.5 py-1 rounded-[4px] hover:bg-[#091E420F] text-[13px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingCheck(true)}
                      className="px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium cursor-pointer"
                    >
                      Add an item
                    </button>
                  )}
                </div>
              )}

              {/* Links / Attachments */}
              {((card.links?.length || 0) > 0 || addingLink) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-[#172B4D]">
                      <Link2 className="w-4 h-4 text-[#44546F]" />
                      <span>Links</span>
                    </div>
                    {!addingLink && (
                      <button
                        type="button"
                        onClick={() => setAddingLink(true)}
                        className="px-2.5 py-1 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 mb-2">
                    {(card.links || []).map((lnk) => (
                      <div
                        key={lnk.id}
                        className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-[6px] border border-[#DCDFE4]"
                      >
                        <a
                          href={lnk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 min-w-0 flex-1 text-[#0C66E4] hover:underline text-[13px] font-medium"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{lnk.title}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => removeCardLink(card.id, lnk.id)}
                          className="p-1 rounded hover:bg-[#FFECEB] text-[#626F86] hover:text-[#AE2E24] cursor-pointer"
                          title="Remove link"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {addingLink && (
                    <form
                      onSubmit={handleAddLink}
                      className="bg-white p-3 rounded-[6px] border border-[#DCDFE4] space-y-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        placeholder="Paste any link (e.g. https://...)"
                        className="w-full px-2.5 py-1.5 text-[13px] rounded-[4px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={linkTitle}
                        onChange={(e) => setLinkTitle(e.target.value)}
                        placeholder="Display text (optional)"
                        className="w-full px-2.5 py-1.5 text-[13px] rounded-[4px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={!linkUrl.trim()}
                          className="px-3 py-1 rounded-[4px] bg-[#0C66E4] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
                        >
                          Attach
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingLink(false)}
                          className="px-2.5 py-1 rounded-[4px] hover:bg-[#091E420F] text-[13px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <div className="flex items-center gap-2 text-[15px] font-semibold text-[#172B4D] mb-2">
                  <MessageSquare className="w-4 h-4 text-[#44546F]" />
                  <span>Notes</span>
                </div>

                <form onSubmit={handleAddNote} className="mb-3">
                  <div className="bg-white rounded-[8px] border border-[#DCDFE4] focus-within:border-[#388BFF] overflow-hidden">
                    <textarea
                      rows={2}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write a note or progress update..."
                      className="w-full px-3 py-2 text-[13px] focus:outline-none resize-none"
                    />
                    {noteDraft.trim() && (
                      <div className="px-3 pb-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-3 py-1 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] text-white text-[12px] font-medium cursor-pointer"
                        >
                          Save note
                        </button>
                      </div>
                    )}
                  </div>
                </form>

                {(card.notes?.length || 0) > 0 && (
                  <div className="space-y-2">
                    {card.notes.map((note) => (
                      <div
                        key={note.id}
                        className="bg-white rounded-[8px] px-3 py-2.5 border border-[#DCDFE4] group"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-medium text-[#626F86]">
                            {formatTimestamp(note.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCardNote(card.id, note.id)}
                            className="opacity-0 group-hover:opacity-100 text-[11px] text-[#626F86] hover:text-[#AE2E24] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-[13px] text-[#172B4D] whitespace-pre-wrap">
                          {note.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar Actions */}
            <aside className="w-full md:w-44 shrink-0 space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                  Add to card
                </div>
                <div className="space-y-1.5 relative">
                  {/* Labels Popover */}
                  <button
                    type="button"
                    onClick={() =>
                      setActivePopover(activePopover === 'labels' ? null : 'labels')
                    }
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <Tag className="w-4 h-4 text-[#44546F]" />
                    <span>Labels</span>
                  </button>

                  {activePopover === 'labels' && (
                    <div className="md:absolute md:right-0 md:top-9 w-full md:w-72 bg-white rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-30">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[12px] font-semibold text-[#44546F]">
                          Labels
                        </span>
                        <button
                          type="button"
                          onClick={() => setActivePopover(null)}
                          className="p-0.5 rounded hover:bg-[#091E420F] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5 max-h-52 overflow-y-auto light-scroll mb-2.5">
                        {board.labels.map((lbl) => {
                          const pal =
                            LABEL_PALETTE.find((p) => p.id === lbl.colorId) ||
                            LABEL_PALETTE[0]
                          const selected = (card.labelIds || []).includes(lbl.id)
                          return (
                            <div key={lbl.id} className="flex items-center gap-1.5">
                              {editingLabelId === lbl.id ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault()
                                    updateBoardLabel(board.id, lbl.id, {
                                      name: editingLabelName.trim(),
                                    })
                                    setEditingLabelId(null)
                                  }}
                                  className="flex-1 flex gap-1"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingLabelName}
                                    onChange={(e) => setEditingLabelName(e.target.value)}
                                    className="flex-1 px-2 py-1 text-[12px] rounded border border-[#388BFF] focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="px-2 py-1 rounded bg-[#0C66E4] text-white text-[11px] cursor-pointer"
                                  >
                                    Save
                                  </button>
                                </form>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => toggleCardLabel(card.id, lbl.id)}
                                    className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-[4px] text-[12px] font-semibold cursor-pointer hover:opacity-90"
                                    style={{ backgroundColor: pal.bg, color: pal.text }}
                                  >
                                    <span>{lbl.name || pal.defaultName}</span>
                                    {selected && <Check className="w-3.5 h-3.5" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingLabelId(lbl.id)
                                      setEditingLabelName(lbl.name || '')
                                    }}
                                    className="p-1.5 rounded hover:bg-[#F1F2F4] text-[#626F86] cursor-pointer"
                                    title="Rename label"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (!newLabelName.trim()) return
                          const createdId = addBoardLabel(board.id, {
                            name: newLabelName,
                            colorId: newLabelColor,
                          })
                          toggleCardLabel(card.id, createdId)
                          setNewLabelName('')
                        }}
                        className="pt-2 border-t border-[#DCDFE4] space-y-2"
                      >
                        <input
                          type="text"
                          value={newLabelName}
                          onChange={(e) => setNewLabelName(e.target.value)}
                          placeholder="Create new label..."
                          className="w-full px-2 py-1 text-[12px] rounded-[4px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex gap-1">
                            {LABEL_PALETTE.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setNewLabelColor(p.id)}
                                className={`w-5 h-5 rounded-[3px] cursor-pointer ${
                                  newLabelColor === p.id ? 'ring-2 ring-[#0C66E4]' : ''
                                }`}
                                style={{ backgroundColor: p.strong }}
                              />
                            ))}
                          </div>
                          <button
                            type="submit"
                            disabled={!newLabelName.trim()}
                            className="px-2.5 py-1 rounded-[4px] bg-[#0C66E4] text-white text-[11px] font-medium cursor-pointer disabled:opacity-40"
                          >
                            Add
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAddingCheck(true)
                      requestAnimationFrame(() => checkInputRef.current?.focus())
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4 text-[#44546F]" />
                    <span>Checklist</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      try {
                        dueInputRef.current?.showPicker?.()
                      } catch {
                        // Ignore browsers that restrict programmatic showPicker
                      }
                      dueInputRef.current?.focus()
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-[#44546F]" />
                    <span>Dates</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddingLink(true)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <Link2 className="w-4 h-4 text-[#44546F]" />
                    <span>Link</span>
                  </button>

                  {/* Cover Popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setActivePopover(activePopover === 'cover' ? null : 'cover')
                      }
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                    >
                      <Palette className="w-4 h-4 text-[#44546F]" />
                      <span>Cover</span>
                    </button>

                    {activePopover === 'cover' && (
                      <div className="md:absolute md:right-0 md:top-full md:mt-1 w-full md:w-60 bg-white rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-30">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[12px] font-semibold text-[#44546F]">
                          Card cover
                        </span>
                        <button
                          type="button"
                          onClick={() => setActivePopover(null)}
                          className="p-0.5 rounded hover:bg-[#091E420F] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {COVER_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            title={c.name}
                            onClick={() => {
                              updateCard(card.id, { coverColor: c.hex || c.bg || '' })
                              setActivePopover(null)
                            }}
                            className={`h-7 rounded-[4px] border text-[11px] font-medium cursor-pointer ${
                              card.coverColor === (c.hex || c.bg || '')
                                ? 'ring-2 ring-[#0C66E4] ring-offset-1'
                                : 'border-[#DCDFE4]'
                            }`}
                            style={{ backgroundColor: c.hex || c.bg || '#F1F2F4' }}
                          >
                            {!c.hex && 'None'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                  Actions
                </div>
                <div className="space-y-1.5 relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMoveTargetListId(list.id)
                      setMoveTargetIndex(Math.max(0, list.cardIds.indexOf(card.id)))
                      setActivePopover(activePopover === 'move' ? null : 'move')
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4 text-[#44546F]" />
                    <span>Move</span>
                  </button>

                  {activePopover === 'move' && (
                    <form
                      onSubmit={handleMoveSubmit}
                      className="md:absolute md:right-0 md:top-9 w-full md:w-64 bg-white rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-30 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-[#44546F]">
                          Move card
                        </span>
                        <button
                          type="button"
                          onClick={() => setActivePopover(null)}
                          className="p-0.5 rounded hover:bg-[#091E420F] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#626F86] mb-1">
                          List
                        </label>
                        <select
                          value={moveTargetListId}
                          onChange={(e) => {
                            setMoveTargetListId(e.target.value)
                            setMoveTargetIndex(0)
                          }}
                          className="w-full px-2 py-1.5 text-[13px] rounded-[4px] border border-[#DCDFE4]"
                        >
                          {boardLists.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#626F86] mb-1">
                          Position
                        </label>
                        <select
                          value={moveTargetIndex}
                          onChange={(e) => setMoveTargetIndex(Number(e.target.value))}
                          className="w-full px-2 py-1.5 text-[13px] rounded-[4px] border border-[#DCDFE4]"
                        >
                          {Array.from({ length: maxMovePositions }, (_, i) => (
                            <option key={i} value={i}>
                              {i + 1}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] text-white text-[13px] font-medium cursor-pointer"
                      >
                        Move
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const copyId = duplicateCard(list.id, card.id)
                      setSelectedCardId(copyId)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#091E420F] hover:bg-[#091E421F] text-[13px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-[#44546F]" />
                    <span>Copy</span>
                  </button>

                  {activePopover === 'delete' ? (
                    <div className="bg-[#FFECEB] border border-[#FFD5D2] rounded-[6px] p-2 space-y-2">
                      <p className="text-[12px] text-[#AE2E24] font-medium">
                        Delete this card?
                      </p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => deleteCard(list.id, card.id)}
                          className="flex-1 py-1 rounded-[4px] bg-[#C9372C] hover:bg-[#AE2E24] text-white text-[12px] font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivePopover(null)}
                          className="px-2 py-1 rounded-[4px] bg-white border border-[#DCDFE4] text-[12px] cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActivePopover('delete')}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#FFECEB] hover:bg-[#FFD5D2] text-[13px] font-medium text-[#AE2E24] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
