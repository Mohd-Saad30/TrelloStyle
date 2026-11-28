import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Filter,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react'

import { useBoardStore } from '../store/useBoardStore'
import { BOARD_THEMES, CARD_PRIORITIES, getThemeById } from '../data/seedData'

export default function TopBar({ theme, searchInputRef }) {
  const boards = useBoardStore((s) => s.boards)
  const boardOrder = useBoardStore((s) => s.boardOrder)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const searchQuery = useBoardStore((s) => s.searchQuery)
  const filterLabelIds = useBoardStore((s) => s.filterLabelIds)
  const filterDue = useBoardStore((s) => s.filterDue)
  const filterPriority = useBoardStore((s) => s.filterPriority)

  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const createBoard = useBoardStore((s) => s.createBoard)
  const toggleBoardStar = useBoardStore((s) => s.toggleBoardStar)
  const setSearchQuery = useBoardStore((s) => s.setSearchQuery)
  const toggleFilterLabel = useBoardStore((s) => s.toggleFilterLabel)
  const setFilterDue = useBoardStore((s) => s.setFilterDue)
  const setFilterPriority = useBoardStore((s) => s.setFilterPriority)
  const clearFilters = useBoardStore((s) => s.clearFilters)

  const [openMenu, setOpenMenu] = useState(null) // 'boards' | 'create' | 'filter' | null
  const [boardSearch, setBoardSearch] = useState('')
  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [newBoardTheme, setNewBoardTheme] = useState('cobalt')

  const containerRef = useRef(null)
  const activeBoard = boards[activeBoardId]

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenMenu(null)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  const orderedBoards = boardOrder.map((id) => boards[id]).filter(Boolean)
  const filteredBoards = orderedBoards.filter((b) =>
    b.title.toLowerCase().includes(boardSearch.trim().toLowerCase()),
  )
  const starredBoards = filteredBoards.filter((b) => b.starred)
  const otherBoards = filteredBoards.filter((b) => !b.starred)

  const activeFilterCount =
    filterLabelIds.length +
    (filterDue !== 'all' ? 1 : 0) +
    (filterPriority !== 'all' ? 1 : 0)

  const isLight = theme.isLight
  const barClasses = isLight
    ? 'bg-white border-b border-[#DCDFE4] text-[#172B4D]'
    : 'bg-black/20 border-b border-white/15 text-white backdrop-blur-[6px]'

  const pillBtn = isLight
    ? 'hover:bg-[#091E420F] text-[#172B4D]'
    : 'hover:bg-white/20 text-white'

  const handleCreateBoard = (e) => {
    e.preventDefault()
    if (!newBoardTitle.trim()) return
    createBoard({ title: newBoardTitle, themeId: newBoardTheme })
    setNewBoardTitle('')
    setNewBoardTheme('cobalt')
    setOpenMenu(null)
  }

  return (
    <header
      ref={containerRef}
      className={`relative z-30 h-11 px-3 flex items-center justify-between gap-2 select-none ${barClasses}`}
    >
      {/* Left: Brand & Board Switcher & Create */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => setOpenMenu(openMenu === 'boards' ? null : 'boards')}
          className={`flex items-center gap-2 px-2 py-1 rounded-[4px] font-bold text-[15px] tracking-[-0.01em] transition-colors cursor-pointer ${pillBtn}`}
        >
          <span
            className={`w-5 h-5 rounded-[4px] flex items-center justify-center ${
              isLight ? 'bg-[#0C66E4] text-white' : 'bg-white/95 text-[#0C66E4]'
            }`}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <rect x="2" y="2" width="5" height="12" rx="1.2" />
              <rect x="9" y="2" width="5" height="8" rx="1.2" />
            </svg>
          </span>
          <span className="hidden sm:inline">TaskBoard</span>
        </button>

        {/* Boards Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'boards' ? null : 'boards')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
              openMenu === 'boards'
                ? isLight
                  ? 'bg-[#E9F2FF] text-[#0C66E4]'
                  : 'bg-white/25'
                : pillBtn
            }`}
          >
            <span>Boards</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </button>

          {openMenu === 'boards' && (
            <div className="absolute left-0 top-full mt-1.5 w-76 bg-white text-[#172B4D] rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-2.5 z-50">
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-[#626F86] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={boardSearch}
                  onChange={(e) => setBoardSearch(e.target.value)}
                  placeholder="Find a board..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-[13px] rounded-[4px] border border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none bg-[#FAFBFC]"
                />
              </div>

              <div className="max-h-72 overflow-y-auto light-scroll space-y-2">
                {starredBoards.length > 0 && (
                  <div>
                    <div className="px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#626F86]">
                      Starred boards
                    </div>
                    <div className="space-y-0.5">
                      {starredBoards.map((board) => (
                        <BoardRow
                          key={board.id}
                          board={board}
                          isActive={board.id === activeBoardId}
                          onSelect={() => {
                            setActiveBoard(board.id)
                            setOpenMenu(null)
                          }}
                          onToggleStar={() => toggleBoardStar(board.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#626F86]">
                    Your boards ({otherBoards.length + starredBoards.length})
                  </div>
                  {filteredBoards.length === 0 ? (
                    <div className="px-2 py-3 text-[13px] text-[#626F86] text-center">
                      No matching boards
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {otherBoards.map((board) => (
                        <BoardRow
                          key={board.id}
                          board={board}
                          isActive={board.id === activeBoardId}
                          onSelect={() => {
                            setActiveBoard(board.id)
                            setOpenMenu(null)
                          }}
                          onToggleStar={() => toggleBoardStar(board.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-[#DCDFE4]">
                <button
                  type="button"
                  onClick={() => setOpenMenu('create')}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-[13px] font-medium text-[#0C66E4] hover:bg-[#E9F2FF] rounded-[4px] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create new board</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Create Board Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'create' ? null : 'create')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
              isLight
                ? 'bg-[#0C66E4] text-white hover:bg-[#0055CC]'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>

          {openMenu === 'create' && (
            <form
              onSubmit={handleCreateBoard}
              className="absolute left-0 top-full mt-1.5 w-76 bg-white text-[#172B4D] rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-50"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-semibold text-[#44546F]">
                  Create board
                </span>
                <button
                  type="button"
                  onClick={() => setOpenMenu(null)}
                  className="p-1 rounded hover:bg-[#091E420F] text-[#626F86] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                className="h-20 rounded-[6px] mb-3 p-3 flex items-end relative overflow-hidden border border-[#091E4214]"
                style={{ backgroundColor: getThemeById(newBoardTheme).bg }}
              >
                <div className="flex gap-1.5 w-full opacity-90">
                  <div className="w-1/3 h-10 bg-white/85 rounded-[4px]" />
                  <div className="w-1/3 h-12 bg-white/85 rounded-[4px]" />
                  <div className="w-1/3 h-7 bg-white/85 rounded-[4px]" />
                </div>
              </div>

              <div className="mb-3">
                <div className="text-[11px] font-semibold text-[#44546F] mb-1.5">
                  Background
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {BOARD_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.name}
                      onClick={() => setNewBoardTheme(t.id)}
                      className={`h-7 rounded-[4px] border cursor-pointer transition-transform ${
                        newBoardTheme === t.id
                          ? 'ring-2 ring-[#0C66E4] ring-offset-1 border-white scale-105'
                          : 'border-[#091E4224] hover:opacity-90'
                      }`}
                      style={{ backgroundColor: t.bg }}
                    />
                  ))}
                </div>
              </div>

              <div className="mb-3">
                <label
                  htmlFor="new-board-title"
                  className="block text-[11px] font-semibold text-[#44546F] mb-1"
                >
                  Board title
                </label>
                <input
                  id="new-board-title"
                  type="text"
                  autoFocus
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  placeholder="e.g. Q1 Roadmap"
                  className="w-full px-2.5 py-1.5 text-[13px] rounded-[4px] border-2 border-[#DCDFE4] focus:border-[#388BFF] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!newBoardTitle.trim()}
                className="w-full py-1.5 rounded-[4px] text-[13px] font-medium bg-[#0C66E4] text-white hover:bg-[#0055CC] disabled:bg-[#091E420F] disabled:text-[#091E424F] transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Create
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Right: Search & Filters */}
      {activeBoard && (
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Search
              className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                isLight ? 'text-[#626F86]' : 'text-white/80'
              }`}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cards (/)"
              className={`w-36 sm:w-52 pl-8 pr-7 py-1 text-[13px] rounded-[4px] border focus:outline-none transition-all ${
                isLight
                  ? 'bg-[#FAFBFC] border-[#DCDFE4] text-[#172B4D] placeholder:text-[#626F86] focus:border-[#388BFF] focus:bg-white'
                  : 'bg-white/15 border-white/20 text-white placeholder:text-white/75 focus:bg-white focus:text-[#172B4D] focus:placeholder:text-[#626F86] focus:border-white'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-black/10 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5 opacity-75" />
              </button>
            )}
          </div>

          {/* Filter Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'filter' ? null : 'filter')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? isLight
                    ? 'bg-[#E9F2FF] text-[#0C66E4]'
                    : 'bg-white text-[#172B4D]'
                  : pillBtn
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Filter</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0 text-[11px] font-semibold rounded-full bg-[#0C66E4] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {openMenu === 'filter' && (
              <div className="absolute right-0 top-full mt-1.5 w-76 bg-white text-[#172B4D] rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[13px] font-semibold text-[#44546F]">
                    Filter cards
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-[12px] text-[#0C66E4] hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Due & Completion */}
                <div className="mb-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#626F86] mb-1.5">
                    Due date & status
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'all', label: 'All cards' },
                      { id: 'incomplete', label: 'Active only' },
                      { id: 'completed', label: 'Completed' },
                      { id: 'overdue', label: 'Overdue' },
                      { id: 'dueSoon', label: 'Due soon' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterDue(opt.id)}
                        className={`px-2 py-1 text-left text-[12px] rounded-[4px] border cursor-pointer transition-colors ${
                          filterDue === opt.id
                            ? 'bg-[#E9F2FF] border-[#388BFF] text-[#0C66E4] font-medium'
                            : 'border-[#DCDFE4] hover:bg-[#F1F2F4]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Priority */}
                <div className="mb-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#626F86] mb-1.5">
                    Priority
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFilterPriority('all')}
                      className={`px-2 py-1 text-[12px] rounded-[4px] border cursor-pointer ${
                        filterPriority === 'all'
                          ? 'bg-[#E9F2FF] border-[#388BFF] text-[#0C66E4] font-medium'
                          : 'border-[#DCDFE4] hover:bg-[#F1F2F4]'
                      }`}
                    >
                      Any
                    </button>
                    {CARD_PRIORITIES.filter((p) => p.id !== 'none').map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFilterPriority(p.id)}
                        className={`px-2 py-1 text-[12px] rounded-[4px] border cursor-pointer ${
                          filterPriority === p.id
                            ? 'bg-[#E9F2FF] border-[#388BFF] text-[#0C66E4] font-medium'
                            : 'border-[#DCDFE4] hover:bg-[#F1F2F4]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Labels */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#626F86] mb-1.5">
                    Labels
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeBoard.labels.map((lbl) => {
                      const active = filterLabelIds.includes(lbl.id)
                      return (
                        <button
                          key={lbl.id}
                          type="button"
                          onClick={() => toggleFilterLabel(lbl.id)}
                          className={`px-2 py-1 text-[12px] rounded-[4px] border cursor-pointer transition-all ${
                            active
                              ? 'bg-[#E9F2FF] border-[#388BFF] text-[#0C66E4] font-medium'
                              : 'border-[#DCDFE4] hover:bg-[#F1F2F4]'
                          }`}
                        >
                          {lbl.name || lbl.colorId}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function BoardRow({ board, isActive, onSelect, onToggleStar }) {
  const boardTheme = getThemeById(board.themeId)
  return (
    <div
      className={`flex items-center justify-between gap-2 px-1.5 py-1 rounded-[4px] group ${
        isActive ? 'bg-[#E9F2FF]' : 'hover:bg-[#F1F2F4]'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
      >
        <span
          className="w-7 h-5 rounded-[3px] shrink-0 border border-[#091E4224]"
          style={{ backgroundColor: boardTheme.bg }}
        />
        <span
          className={`text-[13px] truncate ${
            isActive ? 'font-semibold text-[#0C66E4]' : 'font-medium text-[#172B4D]'
          }`}
        >
          {board.title}
        </span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggleStar()
        }}
        title={board.starred ? 'Unstar board' : 'Star board'}
        className={`p-1 rounded hover:bg-[#091E420F] cursor-pointer ${
          board.starred ? 'text-[#E2B203]' : 'text-[#8993A4] opacity-0 group-hover:opacity-100'
        }`}
      >
        <Star className="w-3.5 h-3.5" fill={board.starred ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}
