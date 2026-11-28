import { useEffect, useRef, useState } from 'react'
import { BOARD_THEMES } from '../data/seedData'
import {
  Calendar,
  Check,
  Download,
  FileText,
  Kanban,
  MoreHorizontal,
  RotateCcw,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import { useBoardStore } from '../store/useBoardStore'

export default function BoardHeader({
  board,
  theme,
  isFiltered,
  visibleCardCount,
  totalCardCount,
  onOpenSummary,
}) {
  const activeView = useBoardStore((s) => s.activeView)
  const showLabelText = useBoardStore((s) => s.showLabelText)
  const boardOrder = useBoardStore((s) => s.boardOrder)

  const setActiveView = useBoardStore((s) => s.setActiveView)
  const toggleShowLabelText = useBoardStore((s) => s.toggleShowLabelText)
  const renameBoard = useBoardStore((s) => s.renameBoard)
  const setBoardTheme = useBoardStore((s) => s.setBoardTheme)
  const toggleBoardStar = useBoardStore((s) => s.toggleBoardStar)
  const clearFilters = useBoardStore((s) => s.clearFilters)
  const clearCompletedOnBoard = useBoardStore((s) => s.clearCompletedOnBoard)
  const exportWorkspace = useBoardStore((s) => s.exportWorkspace)
  const importWorkspace = useBoardStore((s) => s.importWorkspace)
  const resetDemoWorkspace = useBoardStore((s) => s.resetDemoWorkspace)
  const deleteBoard = useBoardStore((s) => s.deleteBoard)
  const showToast = useBoardStore((s) => s.showToast)

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(board.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const menuRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
        setConfirmDelete(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  const commitTitle = () => {
    if (titleDraft.trim() && titleDraft.trim() !== board.title) {
      renameBoard(board.id, titleDraft)
    } else {
      setTitleDraft(board.title)
    }
    setEditingTitle(false)
  }

  const handleExport = () => {
    const json = exportWorkspace()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `taskboard-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Workspace exported as JSON')
    setMenuOpen(false)
  }

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const ok = importWorkspace(String(reader.result || ''))
      if (!ok) {
        showToast('Invalid JSON backup file')
      }
      setMenuOpen(false)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const isLight = theme.isLight
  const textMain = isLight ? 'text-[#172B4D]' : 'text-white'
  const subBarBg = isLight
    ? 'bg-[#FFFFFF]/80 border-b border-[#DCDFE4]'
    : 'bg-black/10'
  const ghostBtn = isLight
    ? 'hover:bg-[#091E420F] text-[#172B4D]'
    : 'hover:bg-white/20 text-white'

  return (
    <div
      className={`relative z-20 px-3 sm:px-4 h-13 flex items-center justify-between gap-3 ${subBarBg}`}
    >
      {/* Left: Editable Title, Star, View Switcher */}
      <div className="flex items-center gap-2 min-w-0">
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
                setTitleDraft(board.title)
                setEditingTitle(false)
              }
            }}
            className="px-2.5 py-1 text-[18px] font-bold rounded-[4px] bg-white text-[#172B4D] border-2 border-[#388BFF] focus:outline-none min-w-44"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTitleDraft(board.title)
              setEditingTitle(true)
            }}
            title="Click to rename board"
            className={`px-2 py-1 rounded-[4px] text-[18px] font-bold tracking-[-0.01em] truncate transition-colors cursor-pointer ${textMain} ${
              isLight ? 'hover:bg-[#091E420F]' : 'hover:bg-white/15'
            }`}
          >
            {board.title}
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleBoardStar(board.id)}
          title={board.starred ? 'Remove from starred' : 'Star this board'}
          className={`p-1.5 rounded-[4px] transition-colors cursor-pointer ${ghostBtn}`}
        >
          <Star
            className={`w-4 h-4 ${board.starred ? 'text-[#F5CD47]' : ''}`}
            fill={board.starred ? 'currentColor' : 'none'}
          />
        </button>

        {/* View switcher: Board vs Calendar */}
        <div
          className={`flex items-center p-0.5 rounded-[6px] ${
            isLight ? 'bg-[#091E420F]' : 'bg-black/20'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveView('board')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
              activeView === 'board'
                ? 'bg-white text-[#172B4D] shadow-xs'
                : isLight
                  ? 'text-[#44546F] hover:text-[#172B4D]'
                  : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('calendar')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
              activeView === 'calendar'
                ? 'bg-white text-[#172B4D] shadow-xs'
                : isLight
                  ? 'text-[#44546F] hover:text-[#172B4D]'
                  : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {/* Right: Filter count pill & Board menu */}
      <div className="flex items-center gap-2 shrink-0">
        {isFiltered && (
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[12px] font-medium ${
              isLight
                ? 'bg-[#E9F2FF] text-[#0C66E4]'
                : 'bg-white text-[#172B4D]'
            }`}
          >
            <span>
              {visibleCardCount} of {totalCardCount} cards
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="p-0.5 rounded hover:bg-[#091E420F] cursor-pointer"
              title="Clear filters"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenSummary}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${ghostBtn}`}
          title="View board summary"
        >
          <FileText className="w-4 h-4" />
          <span className="hidden sm:inline">Summary</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev)
              setConfirmDelete(false)
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${ghostBtn}`}
            title="Board menu"
          >
            <MoreHorizontal className="w-4 h-4" />
            <span className="hidden md:inline">Menu</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-white text-[#172B4D] rounded-[8px] shadow-[0_8px_16px_-4px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)] border border-[#DCDFE4] p-3 z-50">
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#DCDFE4]">
                <span className="text-[13px] font-semibold text-[#44546F]">
                  Board settings
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="p-1 rounded hover:bg-[#091E420F] text-[#626F86] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Background Theme Picker */}
              <div className="mb-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#626F86] mb-1.5">
                  Background
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {BOARD_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.name}
                      onClick={() => setBoardTheme(board.id, t.id)}
                      className={`h-7 rounded-[4px] border flex items-center justify-center cursor-pointer ${
                        board.themeId === t.id
                          ? 'ring-2 ring-[#0C66E4] ring-offset-1 border-white'
                          : 'border-[#091E4224] hover:opacity-90'
                      }`}
                      style={{ backgroundColor: t.bg }}
                    >
                      {board.themeId === t.id && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            t.isLight ? 'text-[#172B4D]' : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Menu Actions */}
              <div className="space-y-0.5 text-[13px] pt-2 border-t border-[#DCDFE4]">
                <button
                  type="button"
                  onClick={toggleShowLabelText}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#44546F]" />
                    <span>Show label text on cards</span>
                  </span>
                  <span
                    className={`w-8 h-4.5 rounded-full transition-colors flex items-center px-0.5 ${
                      showLabelText ? 'bg-[#0C66E4]' : 'bg-[#8993A4]'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                        showLabelText ? 'translate-x-3.5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearCompletedOnBoard(board.id)
                    setMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] text-left cursor-pointer"
                >
                  <Check className="w-4 h-4 text-[#44546F]" />
                  <span>Clear completed cards</span>
                </button>

                <button
                  type="button"
                  onClick={handleExport}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] text-left cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#44546F]" />
                  <span>Export backup (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] text-left cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#44546F]" />
                  <span>Import backup (.json)</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => {
                    resetDemoWorkspace()
                    setMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] hover:bg-[#F1F2F4] text-left cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#44546F]" />
                  <span>Clear all boards</span>
                </button>
              </div>

              {/* Delete Board */}
              {boardOrder.length > 0 && (
                <div className="mt-2 pt-2 border-t border-[#DCDFE4]">
                  {confirmDelete ? (
                    <div className="bg-[#FFECEB] border border-[#FFD5D2] rounded-[6px] p-2">
                      <p className="text-[12px] text-[#AE2E24] font-medium mb-2">
                        Delete &ldquo;{board.title}&rdquo; and all its cards?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            deleteBoard(board.id)
                            setMenuOpen(false)
                          }}
                          className="flex-1 py-1 rounded-[4px] bg-[#C9372C] hover:bg-[#AE2E24] text-white text-[12px] font-medium cursor-pointer"
                        >
                          Delete board
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2.5 py-1 rounded-[4px] bg-white border border-[#DCDFE4] text-[12px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] hover:bg-[#FFECEB] text-[#AE2E24] text-[13px] font-medium text-left cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete board</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
