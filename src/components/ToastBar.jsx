import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useBoardStore } from '../store/useBoardStore'

export default function ToastBar() {
  const toast = useBoardStore((s) => s.toast)
  const undoLastAction = useBoardStore((s) => s.undoLastAction)
  const dismissToast = useBoardStore((s) => s.dismissToast)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => {
      dismissToast()
    }, 5000)
    return () => clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-3 bg-[#172B4D] text-white px-4 py-2.5 rounded-[8px] shadow-[0_8px_20px_rgba(9,30,66,0.35)] text-[13px]">
      <span>{toast.message}</span>
      {toast.canUndo && (
        <button
          type="button"
          onClick={undoLastAction}
          className="text-[#579DFF] hover:underline font-semibold cursor-pointer"
        >
          Undo
        </button>
      )}
      <button
        type="button"
        onClick={dismissToast}
        className="p-0.5 rounded hover:bg-white/15 text-white/75 cursor-pointer"
        title="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
