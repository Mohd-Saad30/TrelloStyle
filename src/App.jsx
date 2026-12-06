import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Analytics } from '@vercel/analytics/react'
import BoardBackground from './components/BoardBackground'
import BoardHeader from './components/BoardHeader'
import BoardSummaryModal from './components/BoardSummaryModal'
import CalendarView from './components/CalendarView'
import CardItem from './components/CardItem'
import CardModal from './components/CardModal'
import ListColumn from './components/ListColumn'
import ToastBar from './components/ToastBar'
import TopBar from './components/TopBar'

import { useDragAndDrop } from './hooks/useDragAndDrop'
import { useBoardStore } from './store/useBoardStore'
import { getDueState } from './utils/dateUtils'
import { getThemeById } from './data/seedData'

export default function App() {
  const boards = useBoardStore((s) => s.boards)
  const lists = useBoardStore((s) => s.lists)
  const cards = useBoardStore((s) => s.cards)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const activeView = useBoardStore((s) => s.activeView)

  const searchQuery = useBoardStore((s) => s.searchQuery)
  const filterLabelIds = useBoardStore((s) => s.filterLabelIds)
  const filterDue = useBoardStore((s) => s.filterDue)
  const filterPriority = useBoardStore((s) => s.filterPriority)
  const selectedCardId = useBoardStore((s) => s.selectedCardId)

  const createBoard = useBoardStore((s) => s.createBoard)
  const addList = useBoardStore((s) => s.addList)
  const moveCard = useBoardStore((s) => s.moveCard)
  const reorderList = useBoardStore((s) => s.reorderList)

  const [addingList, setAddingList] = useState(false)
  const [newListTitle, setNewListTitle] = useState('')
  const [emptyBoardTitle, setEmptyBoardTitle] = useState('')
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [summaryCache, setSummaryCache] = useState({})

  const handleCacheSummary = useCallback((boardId, fingerprint, data) => {
    setSummaryCache((prev) => ({
      ...prev,
      [boardId]: { fingerprint, data },
    }))
  }, [])

  const searchInputRef = useRef(null)
  const listInputRef = useRef(null)

  const activeBoard = activeBoardId ? boards[activeBoardId] : null
  const theme = getThemeById(activeBoard?.themeId || 'cobalt')

  const isFiltered = Boolean(
    searchQuery.trim() ||
      filterLabelIds.length > 0 ||
      filterDue !== 'all' ||
      filterPriority !== 'all',
  )

  const cardMatchesFilter = useCallback(
    (card) => {
      if (!card) return false
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const inTitle = card.title.toLowerCase().includes(q)
        const inDesc = (card.description || '').toLowerCase().includes(q)
        if (!inTitle && !inDesc) return false
      }
      if (filterLabelIds.length > 0) {
        const hasAny = filterLabelIds.some((lid) => (card.labelIds || []).includes(lid))
        if (!hasAny) return false
      }
      if (filterPriority !== 'all' && (card.priority || 'none') !== filterPriority) {
        return false
      }
      if (filterDue !== 'all') {
        const dueState = getDueState(card.dueDate, card.completed)
        if (filterDue === 'completed' && !card.completed) return false
        if (filterDue === 'incomplete' && card.completed) return false
        if (filterDue === 'overdue' && dueState !== 'overdue') return false
        if (filterDue === 'dueSoon' && dueState !== 'dueSoon') return false
      }
      return true
    },
    [searchQuery, filterLabelIds, filterDue, filterPriority],
  )

  
  const handleMoveCard = useCallback(
    ({ cardId, sourceListId, targetListId, targetIndex }) => {
      const targetList = lists[targetListId]
      if (!targetList) return

      if (!isFiltered) {
        moveCard({ cardId, sourceListId, targetListId, targetIndex })
        return
      }

      const rawWithoutDragged = targetList.cardIds.filter((id) => id !== cardId)
      const visibleIds = rawWithoutDragged.filter((id) => cardMatchesFilter(cards[id]))

      let realIndex = rawWithoutDragged.length
      if (targetIndex < visibleIds.length) {
        const anchorId = visibleIds[targetIndex]
        const found = rawWithoutDragged.indexOf(anchorId)
        if (found !== -1) realIndex = found
      }

      moveCard({ cardId, sourceListId, targetListId, targetIndex: realIndex })
    },
    [lists, cards, isFiltered, cardMatchesFilter, moveCard],
  )

  const {
    boardCanvasRef,
    activeDrag,
    dropTarget,
    pointerPos,
    startCardDrag,
    startListDrag,
    consumeJustDragged,
  } = useDragAndDrop({
    activeBoardId,
    onMoveCard: handleMoveCard,
    onReorderList: reorderList,
  })

  
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== '/') return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      searchInputRef.current?.focus()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const boardLists = useMemo(() => {
    if (!activeBoard) return []
    return activeBoard.listIds.map((id) => lists[id]).filter(Boolean)
  }, [activeBoard, lists])

  const { totalCardCount, visibleCardCount } = useMemo(() => {
    let total = 0
    let visible = 0
    for (const list of boardLists) {
      for (const cid of list.cardIds) {
        const card = cards[cid]
        if (!card) continue
        total++
        if (cardMatchesFilter(card)) visible++
      }
    }
    return { totalCardCount: total, visibleCardCount: visible }
  }, [boardLists, cards, cardMatchesFilter])

  const handleAddList = (e) => {
    e.preventDefault()
    if (!activeBoard || !newListTitle.trim()) return
    addList(activeBoard.id, newListTitle)
    setNewListTitle('')
    requestAnimationFrame(() => listInputRef.current?.focus())
  }

  let selectedCard = null
  let selectedCardList = null
  if (selectedCardId && cards[selectedCardId] && activeBoard) {
    selectedCard = cards[selectedCardId]
    selectedCardList = boardLists.find((l) => l.cardIds.includes(selectedCardId)) || null
  }

  const draggedCard =
    activeDrag?.type === 'card' ? cards[activeDrag.cardId] : null
  const draggedList =
    activeDrag?.type === 'list' ? lists[activeDrag.listId] : null

  const renderLists = activeBoard
    ? boardLists.filter(
        (l) => !(activeDrag?.type === 'list' && activeDrag.listId === l.id),
      )
    : []

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden relative">
      <BoardBackground theme={theme} />

      <TopBar theme={theme} searchInputRef={searchInputRef} />

      {!activeBoard ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-[12px] shadow-[0_8px_24px_rgba(9,30,66,0.18)] border border-[#DCDFE4] p-6">
            <h1 className="text-[20px] font-bold text-[#172B4D] mb-1">
              Create your first board
            </h1>
            <p className="text-[13px] text-[#44546F] mb-4">
              Boards hold your lists and cards. Everything saves automatically in your
              browser.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!emptyBoardTitle.trim()) return
                createBoard({ title: emptyBoardTitle, themeId: 'cobalt' })
                setEmptyBoardTitle('')
              }}
              className="space-y-3"
            >
              <input
                type="text"
                autoFocus
                value={emptyBoardTitle}
                onChange={(e) => setEmptyBoardTitle(e.target.value)}
                placeholder="Board name (e.g. Personal Task Board)"
                className="w-full px-3 py-2 text-[14px] rounded-[6px] border-2 border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!emptyBoardTitle.trim()}
                className="w-full py-2 rounded-[6px] bg-[#0C66E4] hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] text-white text-[14px] font-semibold cursor-pointer"
              >
                Create board
              </button>
            </form>
          </div>
        </main>
      ) : (
        <>
          <BoardHeader
            key={activeBoard.id}
            board={activeBoard}
            theme={theme}
            isFiltered={isFiltered}
            visibleCardCount={visibleCardCount}
            totalCardCount={totalCardCount}
            onOpenSummary={() => setSummaryOpen(true)}
          />

          {activeView === 'calendar' ? (
            <CalendarView board={activeBoard} cardMatchesFilter={cardMatchesFilter} />
          ) : (
            <main
              ref={boardCanvasRef}
              data-board-canvas="true"
              className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden board-scroll px-3 sm:px-4 pt-3 pb-4"
            >
              <div className="h-full inline-flex items-start gap-3">
                {draggedList && (
                  <div className="hidden" aria-hidden="true">
                    <ListColumn
                      list={draggedList}
                      board={activeBoard}
                      allLists={boardLists}
                      visibleCards={[]}
                      activeDrag={activeDrag}
                      dropTarget={dropTarget}
                    />
                  </div>
                )}
                {renderLists.map((list, idx) => {
                  const visibleCards = list.cardIds
                    .map((cid) => cards[cid])
                    .filter((c) => c && cardMatchesFilter(c))

                  const showListSlotBefore =
                    activeDrag?.type === 'list' &&
                    dropTarget?.type === 'list' &&
                    dropTarget.index === idx

                  return (
                    <Fragment key={list.id}>
                      {showListSlotBefore && (
                        <div
                          className="w-[272px] shrink-0 rounded-[12px] bg-black/20 border border-white/25"
                          style={{ height: Math.max(120, activeDrag.height || 180) }}
                        />
                      )}
                      <ListColumn
                        list={list}
                        board={activeBoard}
                        allLists={boardLists}
                        visibleCards={visibleCards}
                        activeDrag={activeDrag}
                        dropTarget={dropTarget}
                        onStartCardDrag={startCardDrag}
                        onStartListDrag={startListDrag}
                        consumeJustDragged={consumeJustDragged}
                      />
                    </Fragment>
                  )
                })}

                {activeDrag?.type === 'list' &&
                  dropTarget?.type === 'list' &&
                  dropTarget.index >= renderLists.length && (
                    <div
                      className="w-[272px] shrink-0 rounded-[12px] bg-black/20 border border-white/25"
                      style={{ height: Math.max(120, activeDrag.height || 180) }}
                    />
                  )}

                {/* + Add another list */}
                <div className="w-[272px] shrink-0">
                  {addingList ? (
                    <form
                      onSubmit={handleAddList}
                      className="bg-[#F1F2F4] rounded-[12px] p-2.5 shadow-[0_1px_1px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)]"
                    >
                      <input
                        ref={listInputRef}
                        type="text"
                        autoFocus
                        value={newListTitle}
                        onChange={(e) => setNewListTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setAddingList(false)
                            setNewListTitle('')
                          }
                        }}
                        placeholder="Enter list name..."
                        className="w-full px-2.5 py-1.5 text-[14px] font-medium bg-white text-[#172B4D] rounded-[4px] border-2 border-[#388BFF] focus:outline-none"
                      />
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="submit"
                          disabled={!newListTitle.trim()}
                          className="px-3 py-1.5 rounded-[4px] bg-[#0C66E4] hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] text-white text-[13px] font-medium cursor-pointer disabled:cursor-not-allowed"
                        >
                          Add list
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingList(false)
                            setNewListTitle('')
                          }}
                          className="p-1.5 rounded-[4px] text-[#44546F] hover:bg-[#091E420F] cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingList(true)}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-[12px] text-[14px] font-medium transition-colors cursor-pointer ${
                        theme.isLight
                          ? 'bg-[#091E420F] hover:bg-[#091E421A] text-[#172B4D]'
                          : 'bg-white/24 hover:bg-white/32 text-white'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add another list</span>
                    </button>
                  )}
                </div>
              </div>
            </main>
          )}
        </>
      )}

      {/* Floating Drag Preview */}
      {activeDrag?.type === 'card' && draggedCard && activeBoard && (
        <div
          className="fixed top-0 left-0 pointer-events-none z-50"
          style={{
            width: activeDrag.width,
            transform: `translate3d(${pointerPos.x}px, ${pointerPos.y}px, 0)`,
          }}
        >
          <CardItem
            card={draggedCard}
            listId={activeDrag.sourceListId}
            boardLabels={activeBoard.labels}
            isOverlay
          />
        </div>
      )}

      {activeDrag?.type === 'list' && draggedList && activeBoard && (
        <div
          className="fixed top-0 left-0 pointer-events-none z-50"
          style={{
            width: activeDrag.width,
            maxHeight: '75vh',
            transform: `translate3d(${pointerPos.x}px, ${pointerPos.y}px, 0)`,
          }}
        >
          <ListColumn
            list={draggedList}
            board={activeBoard}
            allLists={boardLists}
            visibleCards={draggedList.cardIds
              .map((cid) => cards[cid])
              .filter((c) => c && cardMatchesFilter(c))}
            isOverlay
          />
        </div>
      )}

      {/* Board Summary Modal */}
      {summaryOpen && activeBoard && (
        <BoardSummaryModal
          key={activeBoard.id}
          board={activeBoard}
          cachedResult={summaryCache[activeBoard.id]}
          onCacheResult={handleCacheSummary}
          onClose={() => setSummaryOpen(false)}
        />
      )}

      {/* Card Detail Modal */}
      {selectedCard && selectedCardList && activeBoard && (
        <CardModal
          key={selectedCard.id}
          card={selectedCard}
          list={selectedCardList}
          board={activeBoard}
        />
      )}

      <ToastBar />
      <Analytics />
    </div>
  )
}
