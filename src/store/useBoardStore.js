import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LABEL_PALETTE } from '../data/seedData'


function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2, none: 3 }



export const useBoardStore = create(
  persist(
    (set, get) => ({
      boards: {},
      boardOrder: [],
      lists: {},
      cards: {},

      activeBoardId: null,

      showLabelText: true,
      activeView: 'board',

      // Ephemeral UI & filter state
      searchQuery: '',
      filterLabelIds: [],
      filterDue: 'all',
      filterPriority: 'all',
      selectedCardId: null,
      toast: null,
      lastUndo: null,

      // UI setters
      setActiveBoard: (boardId) =>
        set({
          activeBoardId: boardId,
          selectedCardId: null,
          searchQuery: '',
          filterLabelIds: [],
          filterDue: 'all',
          filterPriority: 'all',
        }),

      setActiveView: (view) => set({ activeView: view }),
      toggleShowLabelText: () => set((s) => ({ showLabelText: !s.showLabelText })),
      setSelectedCardId: (cardId) => set({ selectedCardId: cardId }),

      setSearchQuery: (searchQuery) => set({ searchQuery }),
      toggleFilterLabel: (labelId) =>
        set((s) => ({
          filterLabelIds: s.filterLabelIds.includes(labelId)
            ? s.filterLabelIds.filter((id) => id !== labelId)
            : [...s.filterLabelIds, labelId],
        })),
      setFilterDue: (filterDue) => set({ filterDue }),
      setFilterPriority: (filterPriority) => set({ filterPriority }),
      clearFilters: () =>
        set({
          searchQuery: '',
          filterLabelIds: [],
          filterDue: 'all',
          filterPriority: 'all',
        }),

      showToast: (message, canUndo = false) => {
        const id = makeId('toast')
        set({ toast: { id, message, canUndo } })
      },
      dismissToast: () => set({ toast: null }),

      // Board CRUD
      createBoard: ({ title, themeId = 'cobalt' }) => {
        const trimmed = title.trim()
        if (!trimmed) return null
        const boardId = makeId('board')
        const todoId = makeId('list')
        const doingId = makeId('list')
        const doneId = makeId('list')

        const labels = LABEL_PALETTE.map((item) => ({
          id: makeId('lbl'),
          colorId: item.id,
          name: item.defaultName,
        }))

        const newBoard = {
          id: boardId,
          title: trimmed,
          themeId,
          starred: false,
          listIds: [todoId, doingId, doneId],
          labels,
          createdAt: Date.now(),
        }

        set((s) => ({
          boards: { ...s.boards, [boardId]: newBoard },
          boardOrder: [...s.boardOrder, boardId],
          lists: {
            ...s.lists,
            [todoId]: { id: todoId, title: 'To Do', collapsed: false, cardIds: [] },
            [doingId]: { id: doingId, title: 'Doing', collapsed: false, cardIds: [] },
            [doneId]: { id: doneId, title: 'Done', collapsed: false, cardIds: [] },
          },
          activeBoardId: boardId,
          activeView: 'board',
        }))
        return boardId
      },

      renameBoard: (boardId, title) => {
        const trimmed = title.trim()
        if (!trimmed) return
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            boards: {
              ...s.boards,
              [boardId]: { ...board, title: trimmed },
            },
          }
        })
      },

      setBoardTheme: (boardId, themeId) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            boards: {
              ...s.boards,
              [boardId]: { ...board, themeId },
            },
          }
        }),

      toggleBoardStar: (boardId) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            boards: {
              ...s.boards,
              [boardId]: { ...board, starred: !board.starred },
            },
          }
        }),

      deleteBoard: (boardId) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          const nextBoards = { ...s.boards }
          delete nextBoards[boardId]

          const nextLists = { ...s.lists }
          const nextCards = { ...s.cards }
          for (const lid of board.listIds) {
            const list = nextLists[lid]
            if (list) {
              for (const cid of list.cardIds) {
                delete nextCards[cid]
              }
              delete nextLists[lid]
            }
          }

          const nextOrder = s.boardOrder.filter((id) => id !== boardId)
          const nextActive =
            s.activeBoardId === boardId ? nextOrder[0] || null : s.activeBoardId

          return {
            boards: nextBoards,
            boardOrder: nextOrder,
            lists: nextLists,
            cards: nextCards,
            activeBoardId: nextActive,
            selectedCardId: null,
          }
        }),

      // Board labels
      updateBoardLabel: (boardId, labelId, patch) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            boards: {
              ...s.boards,
              [boardId]: {
                ...board,
                labels: board.labels.map((lbl) =>
                  lbl.id === labelId ? { ...lbl, ...patch } : lbl,
                ),
              },
            },
          }
        }),

      addBoardLabel: (boardId, { name, colorId }) => {
        const labelId = makeId('lbl')
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            boards: {
              ...s.boards,
              [boardId]: {
                ...board,
                labels: [...board.labels, { id: labelId, name: name.trim(), colorId }],
              },
            },
          }
        })
        return labelId
      },

      // List CRUD & Ordering
      addList: (boardId, title) => {
        const trimmed = title.trim()
        if (!trimmed) return null
        const listId = makeId('list')
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          return {
            lists: {
              ...s.lists,
              [listId]: { id: listId, title: trimmed, collapsed: false, cardIds: [] },
            },
            boards: {
              ...s.boards,
              [boardId]: {
                ...board,
                listIds: [...board.listIds, listId],
              },
            },
          }
        })
        return listId
      },

      renameList: (listId, title) => {
        const trimmed = title.trim()
        if (!trimmed) return
        set((s) => {
          const list = s.lists[listId]
          if (!list) return s
          return {
            lists: {
              ...s.lists,
              [listId]: { ...list, title: trimmed },
            },
          }
        })
      },

      toggleListCollapse: (listId) =>
        set((s) => {
          const list = s.lists[listId]
          if (!list) return s
          return {
            lists: {
              ...s.lists,
              [listId]: { ...list, collapsed: !list.collapsed },
            },
          }
        }),

      copyList: (boardId, listId) =>
        set((s) => {
          const board = s.boards[boardId]
          const source = s.lists[listId]
          if (!board || !source) return s

          const newListId = makeId('list')
          const nextCards = { ...s.cards }
          const newCardIds = []

          for (const cid of source.cardIds) {
            const card = s.cards[cid]
            if (!card) continue
            const copyId = makeId('card')
            nextCards[copyId] = {
              ...card,
              id: copyId,
              checklist: card.checklist.map((c) => ({ ...c, id: makeId('chk') })),
              links: card.links.map((l) => ({ ...l, id: makeId('lnk') })),
              notes: card.notes.map((n) => ({ ...n, id: makeId('note') })),
              createdAt: Date.now(),
            }
            newCardIds.push(copyId)
          }

          const idx = board.listIds.indexOf(listId)
          const nextListIds = [...board.listIds]
          nextListIds.splice(idx + 1, 0, newListId)

          return {
            cards: nextCards,
            lists: {
              ...s.lists,
              [newListId]: {
                id: newListId,
                title: `${source.title} (Copy)`,
                collapsed: false,
                cardIds: newCardIds,
              },
            },
            boards: {
              ...s.boards,
              [boardId]: { ...board, listIds: nextListIds },
            },
          }
        }),

      sortListCards: (listId, criteria) =>
        set((s) => {
          const list = s.lists[listId]
          if (!list) return s
          const sorted = [...list.cardIds].sort((aId, bId) => {
            const a = s.cards[aId]
            const b = s.cards[bId]
            if (!a || !b) return 0
            if (criteria === 'title') {
              return a.title.localeCompare(b.title)
            }
            if (criteria === 'priority') {
              return (
                (PRIORITY_RANK[a.priority || 'none'] ?? 3) -
                (PRIORITY_RANK[b.priority || 'none'] ?? 3)
              )
            }
            if (criteria === 'dueDate') {
              if (!a.dueDate && !b.dueDate) return 0
              if (!a.dueDate) return 1
              if (!b.dueDate) return -1
              return a.dueDate.localeCompare(b.dueDate)
            }
            return 0
          })
          return {
            lists: {
              ...s.lists,
              [listId]: { ...list, cardIds: sorted },
            },
          }
        }),

      moveAllCards: (sourceListId, targetListId) =>
        set((s) => {
          if (sourceListId === targetListId) return s
          const src = s.lists[sourceListId]
          const dst = s.lists[targetListId]
          if (!src || !dst || src.cardIds.length === 0) return s
          return {
            lists: {
              ...s.lists,
              [sourceListId]: { ...src, cardIds: [] },
              [targetListId]: { ...dst, cardIds: [...dst.cardIds, ...src.cardIds] },
            },
          }
        }),

      clearCompletedInList: (listId) =>
        set((s) => {
          const list = s.lists[listId]
          if (!list) return s
          const nextCards = { ...s.cards }
          const remaining = []
          let removed = 0
          for (const cid of list.cardIds) {
            if (s.cards[cid]?.completed) {
              delete nextCards[cid]
              removed++
            } else {
              remaining.push(cid)
            }
          }
          if (removed === 0) return s
          return {
            cards: nextCards,
            lists: {
              ...s.lists,
              [listId]: { ...list, cardIds: remaining },
            },
            selectedCardId: nextCards[s.selectedCardId] ? s.selectedCardId : null,
          }
        }),

      reorderList: (boardId, listId, targetIndex) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          const without = board.listIds.filter((id) => id !== listId)
          if (without.length === board.listIds.length) return s
          const clamped = Math.max(0, Math.min(targetIndex, without.length))
          without.splice(clamped, 0, listId)
          return {
            boards: {
              ...s.boards,
              [boardId]: { ...board, listIds: without },
            },
          }
        }),

      deleteList: (boardId, listId) =>
        set((s) => {
          const board = s.boards[boardId]
          const list = s.lists[listId]
          if (!board || !list) return s

          const index = board.listIds.indexOf(listId)
          const deletedCards = {}
          const nextCards = { ...s.cards }
          for (const cid of list.cardIds) {
            if (nextCards[cid]) {
              deletedCards[cid] = nextCards[cid]
              delete nextCards[cid]
            }
          }

          const nextLists = { ...s.lists }
          delete nextLists[listId]

          return {
            boards: {
              ...s.boards,
              [boardId]: {
                ...board,
                listIds: board.listIds.filter((id) => id !== listId),
              },
            },
            lists: nextLists,
            cards: nextCards,
            selectedCardId: nextCards[s.selectedCardId] ? s.selectedCardId : null,
            lastUndo: {
              type: 'list',
              payload: { boardId, list, index, cards: deletedCards },
            },
            toast: {
              id: makeId('toast'),
              message: `Deleted list "${list.title}"`,
              canUndo: true,
            },
          }
        }),

      // Card CRUD & Movement
      addCard: (listId, title, extra = {}) => {
        const trimmed = title.trim()
        if (!trimmed) return null
        const cardId = makeId('card')
        const newCard = {
          id: cardId,
          title: trimmed,
          description: '',
          labelIds: [],
          dueDate: '',
          completed: false,
          status: 'none',
          priority: 'none',
          coverColor: '',
          checklist: [],
          links: [],
          notes: [],
          createdAt: Date.now(),
          ...extra,
        }
        set((s) => {
          const list = s.lists[listId]
          if (!list) return s
          return {
            cards: { ...s.cards, [cardId]: newCard },
            lists: {
              ...s.lists,
              [listId]: { ...list, cardIds: [...list.cardIds, cardId] },
            },
          }
        })
        return cardId
      },

      updateCard: (cardId, patch) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: { ...card, ...patch },
            },
          }
        }),

      toggleCardComplete: (cardId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: { ...card, completed: !card.completed },
            },
          }
        }),

      toggleCardLabel: (cardId, labelId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          const current = card.labelIds || []
          const exists = current.includes(labelId)
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                labelIds: exists
                  ? current.filter((id) => id !== labelId)
                  : [...current, labelId],
              },
            },
          }
        }),

      moveCard: ({ cardId, sourceListId, targetListId, targetIndex }) =>
        set((s) => {
          const srcList = s.lists[sourceListId]
          const dstList = s.lists[targetListId]
          if (!srcList || !dstList) return s
          if (!srcList.cardIds.includes(cardId)) return s

          if (sourceListId === targetListId) {
            const without = srcList.cardIds.filter((id) => id !== cardId)
            const clamped = Math.max(0, Math.min(targetIndex, without.length))
            without.splice(clamped, 0, cardId)
            return {
              lists: {
                ...s.lists,
                [sourceListId]: { ...srcList, cardIds: without },
              },
            }
          }

          const nextSrcIds = srcList.cardIds.filter((id) => id !== cardId)
          const nextDstIds = dstList.cardIds.filter((id) => id !== cardId)
          const clamped = Math.max(0, Math.min(targetIndex, nextDstIds.length))
          nextDstIds.splice(clamped, 0, cardId)

          return {
            lists: {
              ...s.lists,
              [sourceListId]: { ...srcList, cardIds: nextSrcIds },
              [targetListId]: { ...dstList, cardIds: nextDstIds },
            },
          }
        }),

      duplicateCard: (listId, cardId) => {
        const copyId = makeId('card')
        set((s) => {
          const list = s.lists[listId]
          const card = s.cards[cardId]
          if (!list || !card) return s
          const idx = list.cardIds.indexOf(cardId)
          const nextIds = [...list.cardIds]
          nextIds.splice(idx + 1, 0, copyId)
          return {
            cards: {
              ...s.cards,
              [copyId]: {
                ...card,
                id: copyId,
                title: `${card.title} (Copy)`,
                checklist: card.checklist.map((c) => ({ ...c, id: makeId('chk') })),
                links: card.links.map((l) => ({ ...l, id: makeId('lnk') })),
                notes: card.notes.map((n) => ({ ...n, id: makeId('note') })),
                createdAt: Date.now(),
              },
            },
            lists: {
              ...s.lists,
              [listId]: { ...list, cardIds: nextIds },
            },
          }
        })
        return copyId
      },

      deleteCard: (listId, cardId) =>
        set((s) => {
          const list = s.lists[listId]
          const card = s.cards[cardId]
          if (!list || !card) return s
          const index = list.cardIds.indexOf(cardId)
          const nextCards = { ...s.cards }
          delete nextCards[cardId]
          return {
            cards: nextCards,
            lists: {
              ...s.lists,
              [listId]: {
                ...list,
                cardIds: list.cardIds.filter((id) => id !== cardId),
              },
            },
            selectedCardId: s.selectedCardId === cardId ? null : s.selectedCardId,
            lastUndo: {
              type: 'card',
              payload: { listId, card, index },
            },
            toast: {
              id: makeId('toast'),
              message: `Deleted "${card.title}"`,
              canUndo: true,
            },
          }
        }),

      undoLastAction: () =>
        set((s) => {
          const undo = s.lastUndo
          if (!undo) return { toast: null }
          if (undo.type === 'card') {
            const { listId, card, index } = undo.payload
            const list = s.lists[listId]
            if (!list) return { lastUndo: null, toast: null }
            const nextIds = [...list.cardIds]
            nextIds.splice(Math.min(index, nextIds.length), 0, card.id)
            return {
              cards: { ...s.cards, [card.id]: card },
              lists: { ...s.lists, [listId]: { ...list, cardIds: nextIds } },
              lastUndo: null,
              toast: null,
            }
          }
          if (undo.type === 'list') {
            const { boardId, list, index, cards } = undo.payload
            const board = s.boards[boardId]
            if (!board) return { lastUndo: null, toast: null }
            const nextListIds = [...board.listIds]
            nextListIds.splice(Math.min(index, nextListIds.length), 0, list.id)
            return {
              cards: { ...s.cards, ...cards },
              lists: { ...s.lists, [list.id]: list },
              boards: { ...s.boards, [boardId]: { ...board, listIds: nextListIds } },
              lastUndo: null,
              toast: null,
            }
          }
          return { lastUndo: null, toast: null }
        }),

      clearCompletedOnBoard: (boardId) =>
        set((s) => {
          const board = s.boards[boardId]
          if (!board) return s
          const nextCards = { ...s.cards }
          const nextLists = { ...s.lists }
          let removed = 0
          for (const lid of board.listIds) {
            const list = nextLists[lid]
            if (!list) continue
            const remaining = []
            for (const cid of list.cardIds) {
              if (nextCards[cid]?.completed) {
                delete nextCards[cid]
                removed++
              } else {
                remaining.push(cid)
              }
            }
            nextLists[lid] = { ...list, cardIds: remaining }
          }
          if (removed === 0) {
            return {
              toast: { id: makeId('toast'), message: 'No completed cards to clear', canUndo: false },
            }
          }
          return {
            cards: nextCards,
            lists: nextLists,
            selectedCardId: nextCards[s.selectedCardId] ? s.selectedCardId : null,
            toast: {
              id: makeId('toast'),
              message: `Cleared ${removed} completed card${removed === 1 ? '' : 's'}`,
              canUndo: false,
            },
          }
        }),

      // Checklist, links, notes
      addChecklistItem: (cardId, text) => {
        const trimmed = text.trim()
        if (!trimmed) return
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                checklist: [...card.checklist, { id: makeId('chk'), text: trimmed, done: false }],
              },
            },
          }
        })
      },

      toggleChecklistItem: (cardId, itemId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                checklist: card.checklist.map((item) =>
                  item.id === itemId ? { ...item, done: !item.done } : item,
                ),
              },
            },
          }
        }),

      updateChecklistItem: (cardId, itemId, text) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                checklist: card.checklist.map((item) =>
                  item.id === itemId ? { ...item, text } : item,
                ),
              },
            },
          }
        }),

      removeChecklistItem: (cardId, itemId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                checklist: card.checklist.filter((item) => item.id !== itemId),
              },
            },
          }
        }),

      addCardLink: (cardId, { title, url }) => {
        const cleanUrl = url.trim()
        if (!cleanUrl) return
        const normalizedUrl = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                links: [
                  ...card.links,
                  { id: makeId('lnk'), title: title.trim() || normalizedUrl, url: normalizedUrl },
                ],
              },
            },
          }
        })
      },

      removeCardLink: (cardId, linkId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                links: card.links.filter((l) => l.id !== linkId),
              },
            },
          }
        }),

      addCardNote: (cardId, text) => {
        const trimmed = text.trim()
        if (!trimmed) return
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                notes: [{ id: makeId('note'), text: trimmed, createdAt: Date.now() }, ...card.notes],
              },
            },
          }
        })
      },

      removeCardNote: (cardId, noteId) =>
        set((s) => {
          const card = s.cards[cardId]
          if (!card) return s
          return {
            cards: {
              ...s.cards,
              [cardId]: {
                ...card,
                notes: card.notes.filter((n) => n.id !== noteId),
              },
            },
          }
        }),

      // Export / Import / Reset
      exportWorkspace: () => {
        const s = get()
        return JSON.stringify(
          {
            version: 1,
            exportedAt: new Date().toISOString(),
            boards: s.boards,
            boardOrder: s.boardOrder,
            lists: s.lists,
            cards: s.cards,
            activeBoardId: s.activeBoardId,
          },
          null,
          2,
        )
      },

      importWorkspace: (raw) => {
        try {
          const data = typeof raw === 'string' ? JSON.parse(raw) : raw
          if (
            !data ||
            typeof data.boards !== 'object' ||
            !Array.isArray(data.boardOrder) ||
            typeof data.lists !== 'object' ||
            typeof data.cards !== 'object'
          ) {
            return false
          }
          const validOrder = data.boardOrder.filter((id) => Boolean(data.boards[id]))
          set({
            boards: data.boards,
            boardOrder: validOrder,
            lists: data.lists,
            cards: data.cards,
            activeBoardId: data.boards[data.activeBoardId]
              ? data.activeBoardId
              : validOrder[0] || null,
            selectedCardId: null,
            lastUndo: null,
            toast: { id: makeId('toast'), message: 'Workspace imported', canUndo: false },
          })
          return true
        } catch {
          return false
        }
      },

      resetDemoWorkspace: () => {
        set({
          boards: {},
          boardOrder: [],
          lists: {},
          cards: {},
          activeBoardId: null,
          selectedCardId: null,
          lastUndo: null,
          searchQuery: '',
          filterLabelIds: [],
          filterDue: 'all',
          filterPriority: 'all',
          toast: { id: makeId('toast'), message: 'All boards cleared', canUndo: false },
        })
      },
    }),
    {
      name: 'taskboard-trello-workspace-v2',
      partialize: (state) => ({
        boards: state.boards,
        boardOrder: state.boardOrder,
        lists: state.lists,
        cards: state.cards,
        activeBoardId: state.activeBoardId,
        showLabelText: state.showLabelText,
        activeView: state.activeView,
      }),
    },
  ),
)
