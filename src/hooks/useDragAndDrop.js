import { useCallback, useEffect, useRef, useState } from 'react'

const DRAG_THRESHOLD_PX = 5

function isInteractiveElement(target) {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, option, label, [data-no-drag="true"]',
    ),
  )
}

export function useDragAndDrop({ activeBoardId, onMoveCard, onReorderList }) {
  const [activeDrag, setActiveDrag] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)
  const [pointerPos, setPointerPos] = useState({ x: 0, y: 0 })

  const boardCanvasRef = useRef(null)
  const sessionRef = useRef(null)
  const justDraggedRef = useRef(false)
  const onMoveCardRef = useRef(onMoveCard)
  const onReorderListRef = useRef(onReorderList)
  const activeBoardIdRef = useRef(activeBoardId)

  useEffect(() => {
    onMoveCardRef.current = onMoveCard
    onReorderListRef.current = onReorderList
    activeBoardIdRef.current = activeBoardId
  }, [onMoveCard, onReorderList, activeBoardId])

  const computeCardTarget = useCallback((clientX, clientY, draggedCardId) => {
    const zones = document.querySelectorAll('[data-list-dropzone]')
    let matchedListEl = null

    for (const zone of zones) {
      const rect = zone.getBoundingClientRect()
      if (
        clientX >= rect.left - 6 &&
        clientX <= rect.right + 6 &&
        clientY >= rect.top - 40
      ) {
        matchedListEl = zone
        break
      }
    }

    if (!matchedListEl) return null

    const listId = matchedListEl.getAttribute('data-list-dropzone')
    const cardListEl = matchedListEl.querySelector('[data-card-list]')
    if (!cardListEl) return { type: 'card', listId, index: 0 }

    const cardEls = Array.from(cardListEl.querySelectorAll('[data-card-id]')).filter(
      (el) => el.getAttribute('data-card-id') !== draggedCardId,
    )

    let targetIndex = cardEls.length
    for (let i = 0; i < cardEls.length; i++) {
      const rect = cardEls[i].getBoundingClientRect()
      const midY = rect.top + rect.height / 2
      if (clientY < midY) {
        targetIndex = i
        break
      }
    }

    return { type: 'card', listId, index: targetIndex }
  }, [])

  const computeListTarget = useCallback((clientX, draggedListId) => {
    const cols = Array.from(document.querySelectorAll('[data-list-column]')).filter(
      (el) => el.getAttribute('data-list-column') !== draggedListId,
    )
    let targetIndex = cols.length
    for (let i = 0; i < cols.length; i++) {
      const rect = cols[i].getBoundingClientRect()
      const midX = rect.left + rect.width / 2
      if (clientX < midX) {
        targetIndex = i
        break
      }
    }
    return { type: 'list', index: targetIndex }
  }, [])

  const clearDrag = useCallback(() => {
    sessionRef.current = null
    setActiveDrag(null)
    setDropTarget(null)
    document.body.style.userSelect = ''
    document.body.style.cursor = ''
  }, [])

  useEffect(() => {
    let rafId = null

    const autoScrollLoop = () => {
      const session = sessionRef.current
      if (!session || !session.activated) return

      const canvas = boardCanvasRef.current
      if (canvas) {
        const rect = canvas.getBoundingClientRect()
        const edge = 68
        if (session.lastX < rect.left + edge) {
          canvas.scrollLeft -= 10
        } else if (session.lastX > rect.right - edge) {
          canvas.scrollLeft += 10
        }
      }

      if (session.kind === 'card' && session.lastDropTarget?.listId) {
        const listEl = document.querySelector(
          `[data-list-dropzone="${session.lastDropTarget.listId}"] [data-card-list]`,
        )
        if (listEl) {
          const lRect = listEl.getBoundingClientRect()
          const vEdge = 48
          if (session.lastY < lRect.top + vEdge) {
            listEl.scrollTop -= 8
          } else if (session.lastY > lRect.bottom - vEdge) {
            listEl.scrollTop += 8
          }
        }
      }

      rafId = requestAnimationFrame(autoScrollLoop)
    }

    const handlePointerMove = (e) => {
      const session = sessionRef.current
      if (!session) return

      session.lastX = e.clientX
      session.lastY = e.clientY

      if (!session.activated) {
        const dist = Math.hypot(e.clientX - session.startX, e.clientY - session.startY)
        if (dist < DRAG_THRESHOLD_PX) return

        session.activated = true
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
        setActiveDrag(session.dragMeta)
        rafId = requestAnimationFrame(autoScrollLoop)
      }

      setPointerPos({
        x: e.clientX - session.offsetX,
        y: e.clientY - session.offsetY,
      })

      let nextTarget = null
      if (session.kind === 'card') {
        nextTarget = computeCardTarget(e.clientX, e.clientY, session.dragMeta.cardId)
      } else if (session.kind === 'list') {
        nextTarget = computeListTarget(e.clientX, session.dragMeta.listId)
      }

      if (nextTarget) {
        const prev = session.lastDropTarget
        const changed =
          !prev ||
          prev.type !== nextTarget.type ||
          prev.listId !== nextTarget.listId ||
          prev.index !== nextTarget.index
        if (changed) {
          session.lastDropTarget = nextTarget
          setDropTarget(nextTarget)
        }
      } else if (session.lastDropTarget !== null) {
        session.lastDropTarget = null
        setDropTarget(null)
      }
    }

    const handlePointerUp = () => {
      const session = sessionRef.current
      if (!session) return

      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }

      if (session.activated) {
        justDraggedRef.current = true
        setTimeout(() => {
          justDraggedRef.current = false
        }, 40)

        const target = session.lastDropTarget
        if (session.kind === 'card' && target && target.type === 'card') {
          onMoveCardRef.current({
            cardId: session.dragMeta.cardId,
            sourceListId: session.dragMeta.sourceListId,
            targetListId: target.listId,
            targetIndex: target.index,
          })
        } else if (session.kind === 'list' && target && target.type === 'list') {
          onReorderListRef.current(
            activeBoardIdRef.current,
            session.dragMeta.listId,
            target.index,
          )
        }
      }

      clearDrag()
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sessionRef.current?.activated) {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = null
        }
        clearDrag()
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
  }, [clearDrag, computeCardTarget, computeListTarget])

  const startCardDrag = useCallback((e, { cardId, sourceListId }) => {
    if (e.button !== 0 || isInteractiveElement(e.target)) return
    const rect = e.currentTarget.getBoundingClientRect()
    sessionRef.current = {
      kind: 'card',
      activated: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      dragMeta: {
        type: 'card',
        cardId,
        sourceListId,
        width: rect.width,
        height: rect.height,
      },
      lastDropTarget: null,
    }
    setPointerPos({ x: rect.left, y: rect.top })
  }, [])

  const startListDrag = useCallback((e, { listId }) => {
    if (e.button !== 0 || isInteractiveElement(e.target)) return
    const colEl = e.currentTarget.closest('[data-list-column]')
    if (!colEl) return
    const rect = colEl.getBoundingClientRect()
    sessionRef.current = {
      kind: 'list',
      activated: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      dragMeta: {
        type: 'list',
        listId,
        width: rect.width,
        height: rect.height,
      },
      lastDropTarget: null,
    }
    setPointerPos({ x: rect.left, y: rect.top })
  }, [])

  const consumeJustDragged = useCallback(() => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false
      return true
    }
    return false
  }, [])

  return {
    boardCanvasRef,
    activeDrag,
    dropTarget,
    pointerPos,
    startCardDrag,
    startListDrag,
    consumeJustDragged,
  }
}
