import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronsLeftRight,
  ChevronsRightLeft,
  Copy,
  MoreHorizontal,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useBoardStore } from '../store/useBoardStore'
import CardItem from './CardItem'

export default function ListColumn({
  list,
  board,
  allLists,
  visibleCards,
  activeDrag,
  dropTarget,
  isOverlay = false,
  onStartCardDrag,
  onStartListDrag,
  consumeJustDragged,
}) {
  const addCard = useBoardStore((s) => s.addCard)
  const renameList = useBoardStore((s) => s.renameList)
  const toggleListCollapse = useBoardStore((s) => s.toggleListCollapse)
  const copyList = useBoardStore((s) => s.copyList)
  const sortListCards = useBoardStore((s) => s.sortListCards)
  const moveAllCards = useBoardStore((s) => s.moveAllCards)
  const clearCompletedInList = useBoardStore((s) => s.clearCompletedInList)
  const deleteList = useBoardStore((s) => s.deleteList)

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(list.title)
  const [addingCard, setAddingCard] = useState(false)
  const [newCardTitle, setNewCardTitle] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showMoveAll, setShowMoveAll] = useState(false)

  const menuRef = useRef(null)
  const composerInputRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
        setShowMoveAll(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  const commitTitle = () => {
    if (titleDraft.trim() && titleDraft.trim() !== list.title) {
      renameList(list.id, titleDraft)
    } else {
      setTitleDraft(list.title)
    }
    setEditingTitle(false)
  }

  const handleAddCard = (e) => {
    if (e) e.preventDefault()
    const trimmed = newCardTitle.trim()
    if (!trimmed) return
    addCard(list.id, trimmed)
    setNewCardTitle('')
    requestAnimationFrame(() => composerInputRef.current?.focus())
  }

  const isThisListDragged =
    !isOverlay && activeDrag?.type === 'list' && activeDrag.listId === list.id

  const isCardDropTarget =
    !isOverlay &&
    activeDrag?.type === 'card' &&
    dropTarget?.type === 'card' &&
    dropTarget.listId === list.id

  const draggedCardId = activeDrag?.type === 'card' ? activeDrag.cardId : null
  const draggedCardInList = draggedCardId
    ? visibleCards.find((c) => c.id === draggedCardId) || null
    : null
  const renderCards = visibleCards.filter((c) => c.id !== draggedCardId)

  const placeholderHeight = Math.max(44, activeDrag?.height || 56)

  // Collapsed slim list strip (matches Screenshot 1's collapse button!)
  if (list.collapsed) {
    return (
      <div
        data-list-column={isOverlay ? undefined : list.id}
        onPointerDown={(e) => {
          if (!isOverlay && onStartListDrag) {
            onStartListDrag(e, { listId: list.id })
          }
        }}
        className={`w-11 shrink-0 bg-[#F1F2F4] rounded-[12px] flex flex-col items-center py-2.5 gap-3 max-h-full select-none ${
          isOverlay
            ? 'shadow-[0_12px_24px_-4px_rgba(9,30,66,0.28)] rotate-[2deg] cursor-grabbing ring-2 ring-[#388BFF]'
            : isThisListDragged
              ? 'opacity-0 pointer-events-none'
              : 'shadow-[0_1px_1px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] cursor-grab active:cursor-grabbing'
        }`}
      >
        <button
          type="button"
          data-no-drag="true"
          onClick={() => toggleListCollapse(list.id)}
          title="Expand list"
          className="p-1.5 rounded-[6px] text-[#44546F] hover:bg-[#091E420F] cursor-pointer"
        >
          <ChevronsLeftRight className="w-4 h-4" />
        </button>

        <div
          onClick={() => {
            if (consumeJustDragged && consumeJustDragged()) return
            toggleListCollapse(list.id)
          }}
          className="flex-1 flex flex-col items-center gap-2 py-1 cursor-pointer group"
          title={`Expand "${list.title}"`}
        >
          <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-[#091E420F] text-[#44546F]">
            {list.cardIds.length}
          </span>
          <span
            className="text-[14px] font-semibold text-[#172B4D] tracking-tight whitespace-nowrap"
            style={{ writingMode: 'vertical-rl' }}
          >
            {list.title}
          </span>
        </div>
      </div>
    )
  }

  const otherLists = allLists.filter((l) => l.id !== list.id)

  return (
    <section
      data-list-column={isOverlay ? undefined : list.id}
      data-list-dropzone={isOverlay ? undefined : list.id}
      className={`w-[272px] shrink-0 bg-[#F1F2F4] rounded-[12px] flex flex-col max-h-full ${
        isOverlay
          ? 'shadow-[0_12px_24px_-4px_rgba(9,30,66,0.28),0_0_1px_rgba(9,30,66,0.31)] rotate-[2deg] cursor-grabbing ring-2 ring-[#388BFF]'
          : isThisListDragged
            ? 'opacity-0 pointer-events-none'
            : 'shadow-[0_1px_1px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)]'
      }`}
    >
      {/* List Header (Drag handle for reordering lists) */}
      <div
        onPointerDown={(e) => {
          if (!editingTitle && onStartListDrag) {
            onStartListDrag(e, { listId: list.id })
          }
        }}
        className="px-3 pt-2.5 pb-1.5 flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing select-none"
      >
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
                setTitleDraft(list.title)
                setEditingTitle(false)
              }
            }}
            className="flex-1 px-2 py-1 text-[14px] font-semibold text-[#172B4D] bg-white rounded-[4px] border-2 border-[#388BFF] focus:outline-none"
          />
        ) : (
          <h2
            onClick={() => {
              if (consumeJustDragged && consumeJustDragged()) return
              setTitleDraft(list.title)
              setEditingTitle(true)
            }}
            title="Click to rename or drag to reorder list"
            className="flex-1 text-left px-1.5 py-1 rounded-[4px] text-[14px] font-semibold text-[#172B4D] leading-5 truncate hover:bg-[#091E420F]"
          >
            {list.title}
          </h2>
        )}

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            data-no-drag="true"
            onClick={() => toggleListCollapse(list.id)}
            title="Collapse list"
            className="p-1.5 rounded-[6px] text-[#44546F] hover:bg-[#091E420F] transition-colors cursor-pointer"
          >
            <ChevronsRightLeft className="w-4 h-4" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              data-no-drag="true"
              onClick={() => {
                setMenuOpen((prev) => !prev)
                setShowMoveAll(false)
              }}
              title="List actions"
              className="p-1.5 rounded-[6px] text-[#44546F] hover:bg-[#091E420F] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-60 bg-white text-[#172B4D] rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] py-2 z-40 text-[13px]">
                <div className="px-3 pb-1.5 mb-1 border-b border-[#DCDFE4] flex items-center justify-between">
                  <span className="font-semibold text-[#44546F] text-[12px]">
                    List actions
                  </span>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="p-0.5 rounded hover:bg-[#091E420F] text-[#626F86] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {showMoveAll ? (
                  <div className="px-2 py-1">
                    <div className="text-[11px] font-semibold text-[#626F86] px-1 mb-1">
                      Move all cards to:
                    </div>
                    {otherLists.length === 0 ? (
                      <div className="px-1 py-2 text-[12px] text-[#626F86]">
                        No other lists on this board
                      </div>
                    ) : (
                      otherLists.map((target) => (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => {
                            moveAllCards(list.id, target.id)
                            setMenuOpen(false)
                            setShowMoveAll(false)
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] cursor-pointer truncate"
                        >
                          {target.title}
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        setAddingCard(true)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] cursor-pointer"
                    >
                      Add card
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        copyList(board.id, list.id)
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] flex items-center justify-between cursor-pointer"
                    >
                      <span>Copy list</span>
                      <Copy className="w-3.5 h-3.5 text-[#626F86]" />
                    </button>
                    {otherLists.length > 0 && list.cardIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowMoveAll(true)}
                        className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] flex items-center justify-between cursor-pointer"
                      >
                        <span>Move all cards in list</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#626F86]" />
                      </button>
                    )}

                    <div className="my-1 border-t border-[#DCDFE4]" />
                    <div className="px-3 py-1 text-[11px] font-semibold text-[#626F86] uppercase">
                      Sort cards
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sortListCards(list.id, 'dueDate')
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] cursor-pointer"
                    >
                      By due date (soonest)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sortListCards(list.id, 'priority')
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] cursor-pointer"
                    >
                      By priority (highest)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sortListCards(list.id, 'title')
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] cursor-pointer"
                    >
                      Alphabetically (A–Z)
                    </button>

                    <div className="my-1 border-t border-[#DCDFE4]" />
                    <button
                      type="button"
                      onClick={() => {
                        clearCompletedInList(list.id)
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F1F2F4] cursor-pointer"
                    >
                      Clear completed cards
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteList(board.id, list.id)
                        setMenuOpen(false)
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#FFECEB] text-[#AE2E24] flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete list</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Card Stack */}
      <div
        data-card-list={list.id}
        className="px-2 py-0.5 flex flex-col gap-2 overflow-y-auto list-scroll min-h-[8px]"
      >
        {draggedCardInList && (
          <div className="hidden" aria-hidden="true">
            <CardItem
              card={draggedCardInList}
              listId={list.id}
              boardLabels={board.labels}
              isDragging
            />
          </div>
        )}
        {renderCards.map((card, idx) => (
          <Fragment key={card.id}>
            {isCardDropTarget && dropTarget.index === idx && (
              <div
                className="rounded-[8px] bg-[#091E4214] border border-dashed border-[#8590A2]/40 shrink-0 transition-all"
                style={{ height: placeholderHeight }}
              />
            )}
            <CardItem
              card={card}
              listId={list.id}
              boardLabels={board.labels}
              isDragging={false}
              isOverlay={isOverlay}
              onStartDrag={onStartCardDrag}
              consumeJustDragged={consumeJustDragged}
            />
          </Fragment>
        ))}

        {isCardDropTarget && dropTarget.index >= renderCards.length && (
          <div
            className="rounded-[8px] bg-[#091E4214] border border-dashed border-[#8590A2]/40 shrink-0 transition-all"
            style={{ height: placeholderHeight }}
          />
        )}

        {/* Inline Add Card Composer */}
        {addingCard && (
          <form onSubmit={handleAddCard} className="pt-0.5 pb-1">
            <textarea
              ref={composerInputRef}
              autoFocus
              rows={3}
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleAddCard()
                }
                if (e.key === 'Escape') {
                  setAddingCard(false)
                  setNewCardTitle('')
                }
              }}
              placeholder="Enter a title or paste a link..."
              className="w-full px-3 py-2 text-[14px] leading-5 bg-white text-[#172B4D] placeholder:text-[#626F86] rounded-[8px] shadow-[0_1px_1px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] focus:outline-none focus:ring-2 focus:ring-[#388BFF] resize-none"
            />
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="submit"
                disabled={!newCardTitle.trim()}
                className="px-3 py-1.5 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] text-white text-[13px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Add card
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingCard(false)
                  setNewCardTitle('')
                }}
                className="p-1.5 rounded-[4px] text-[#44546F] hover:bg-[#091E420F] cursor-pointer"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer: + Add a card */}
      {!addingCard && (
        <div className="px-2 pt-1.5 pb-2">
          <button
            type="button"
            data-no-drag="true"
            onClick={() => setAddingCard(true)}
            className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-[8px] text-[14px] font-medium text-[#44546F] hover:bg-[#091E420F] hover:text-[#172B4D] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add a card</span>
          </button>
        </div>
      )}
    </section>
  )
}
