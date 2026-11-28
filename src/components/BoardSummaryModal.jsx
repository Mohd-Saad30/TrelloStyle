import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, Copy, FileText, RefreshCw, X } from 'lucide-react'
import { useBoardStore } from '../store/useBoardStore'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

export default function BoardSummaryModal({ board, cachedResult, onCacheResult, onClose }) {
  const lists = useBoardStore((s) => s.lists)
  const cards = useBoardStore((s) => s.cards)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const { payload, fingerprint } = useMemo(() => {
    const labelMap = new Map((board.labels || []).map((l) => [l.id, l.name || l.colorId]))
    const boardLists = board.listIds
      .map((lid) => lists[lid])
      .filter(Boolean)
      .map((list) => ({
        title: list.title,
        cards: list.cardIds
          .map((cid) => cards[cid])
          .filter(Boolean)
          .map((card) => ({
            title: card.title,
            description: card.description || '',
            completed: Boolean(card.completed),
            dueDate: card.dueDate || '',
            status: card.status || 'none',
            priority: card.priority || 'none',
            labels: (card.labelIds || []).map((id) => labelMap.get(id)).filter(Boolean),
            checklistTotal: card.checklist?.length || 0,
            checklistDone: card.checklist?.filter((c) => c.done).length || 0,
          })),
      }))

    const built = {
      boardTitle: board.title,
      lists: boardLists,
    }
    return { payload: built, fingerprint: JSON.stringify(built) }
  }, [board.title, board.listIds, board.labels, lists, cards])

  const hasFreshCache =
    cachedResult?.fingerprint === fingerprint &&
    cachedResult?.data?.provider !== 'local'
  const activeData =
    cachedResult?.fingerprint === fingerprint ? cachedResult.data : null
  const [fetchTrigger, setFetchTrigger] = useState(() => (hasFreshCache ? 0 : 1))

  const latestRef = useRef({ boardId: board.id, payload, fingerprint, onCacheResult })
  useEffect(() => {
    latestRef.current = { boardId: board.id, payload, fingerprint, onCacheResult }
  }, [board.id, payload, fingerprint, onCacheResult])

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  useEffect(() => {
    if (fetchTrigger === 0) return

    const { boardId, payload: bodyPayload, fingerprint: fp, onCacheResult: saveCache } =
      latestRef.current
    const controller = new AbortController()
    let cancelled = false

    async function loadSummary() {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`${API_BASE}/api/boards/summary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        })

        const data = await res.json().catch(() => null)
        if (!res.ok) {
          if (res.status === 404 && !API_BASE) {
            throw new Error(
              'Board summary API is not configured. Set VITE_API_BASE_URL to the deployed Server URL and redeploy.',
            )
          }
          throw new Error(data?.error || `Server returned ${res.status}`)
        }
        if (!cancelled) {
          saveCache(boardId, fp, data)
        }
      } catch (err) {
        if (cancelled || err?.name === 'AbortError') return
        const msg =
          err instanceof TypeError || /failed to fetch|network|proxy/i.test(err?.message || '')
            ? 'Unable to reach the backend server. Start Server with "npm start" inside Server/ and try again.'
            : err?.message || 'Unable to generate board summary.'
        setError(msg)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadSummary()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [fetchTrigger])

  const handleCopy = async () => {
    if (!activeData?.summary) return
    const { summary, metrics } = activeData
    const lines = [
      `# ${board.title} — Summary`,
      `Cards: ${metrics.totalCards} total (${metrics.completedCards} completed, ${metrics.overdueCards} overdue, ${metrics.blockedCards} blocked)`,
      '',
      '## Overview',
      summary.overview,
      '',
      '## Needs Attention',
      ...(summary.attention || []).map((item) => `- ${item}`),
      '',
      '## Highlights',
      ...(summary.highlights || []).map((item) => `- ${item}`),
      '',
      '## Next Steps',
      ...(summary.nextSteps || []).map((item) => `- ${item}`),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard write unavailable
    }
  }

  const providerLabel = activeData
    ? activeData.provider === 'gemini'
      ? `Gemini (${activeData.model})`
      : activeData.provider === 'openai'
        ? `OpenAI (${activeData.model})`
        : 'Server analysis'
    : ''

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center overflow-y-auto px-3 py-8 sm:py-12"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-2xl bg-white text-[#172B4D] rounded-[10px] border border-[#DCDFE4] shadow-[0_12px_32px_rgba(9,30,66,0.28)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#DCDFE4] bg-[#FAFBFC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#0C66E4] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#172B4D] truncate">
                Board summary — {board.title}
              </h2>
            </div>
            {providerLabel && !loading && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-[4px] bg-[#F1F2F4] border border-[#DCDFE4] text-[11px] font-medium text-[#44546F] shrink-0">
                {providerLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFetchTrigger((n) => n + 1)}
              disabled={loading}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#DCDFE4] bg-white hover:bg-[#F1F2F4] text-[12px] font-medium text-[#172B4D] disabled:opacity-50 cursor-pointer"
              title="Regenerate summary"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {activeData && (
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#DCDFE4] bg-white hover:bg-[#F1F2F4] text-[12px] font-medium text-[#172B4D] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1F845A]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#44546F]" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[4px] hover:bg-[#091E420F] text-[#44546F] cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto light-scroll">
          {error && (
            <div className="rounded-[8px] border border-[#FFD5D2] bg-[#FFECEB] p-3.5 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#AE2E24] mt-0.5 shrink-0" />
              <div className="flex-1 text-[13px] text-[#AE2E24]">
                <p className="font-medium">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setFetchTrigger((n) => n + 1)}
                className="px-2.5 py-1 rounded-[4px] bg-white border border-[#FFD5D2] text-[12px] font-medium text-[#AE2E24] hover:bg-[#FFF5F5] cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loading && !activeData && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-[6px] bg-[#F1F2F4] animate-pulse"
                  />
                ))}
              </div>
              <div className="h-16 rounded-[6px] bg-[#F1F2F4] animate-pulse" />
              <div className="h-24 rounded-[6px] bg-[#F1F2F4] animate-pulse" />
            </div>
          )}

          {activeData && (
            <>
              {activeData.notice && (
                <div className="rounded-[6px] border border-[#DCDFE4] bg-[#FAFBFC] px-3 py-2 text-[12px] text-[#44546F]">
                  {activeData.notice}
                </div>
              )}

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <MetricBox label="Total cards" value={activeData.metrics.totalCards} />
                <MetricBox
                  label="Completed"
                  value={activeData.metrics.completedCards}
                  tone="green"
                />
                <MetricBox
                  label="Overdue"
                  value={activeData.metrics.overdueCards}
                  tone={activeData.metrics.overdueCards > 0 ? 'red' : 'neutral'}
                />
                <MetricBox
                  label="Blocked"
                  value={activeData.metrics.blockedCards}
                  tone={activeData.metrics.blockedCards > 0 ? 'amber' : 'neutral'}
                />
              </div>

              {/* Overview */}
              <section>
                <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#44546F] mb-1.5">
                  Overview
                </h3>
                <p className="text-[14px] leading-6 text-[#172B4D]">
                  {activeData.summary.overview}
                </p>
              </section>

              {/* Needs Attention */}
              <SummarySection
                title="Needs attention"
                items={activeData.summary.attention}
                dotColor="#C9372C"
              />

              {/* Highlights */}
              <SummarySection
                title="Progress & highlights"
                items={activeData.summary.highlights}
                dotColor="#1F845A"
              />

              {/* Next Steps */}
              <SummarySection
                title="Next steps"
                items={activeData.summary.nextSteps}
                dotColor="#0C66E4"
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricBox({ label, value, tone = 'neutral' }) {
  const valueColor =
    tone === 'green'
      ? 'text-[#216E4E]'
      : tone === 'red'
        ? 'text-[#AE2E24]'
        : tone === 'amber'
          ? 'text-[#7F5F01]'
          : 'text-[#172B4D]'

  return (
    <div className="rounded-[6px] border border-[#DCDFE4] bg-[#FAFBFC] px-3 py-2.5">
      <div className="text-[11px] font-medium text-[#626F86]">{label}</div>
      <div className={`text-[20px] font-semibold leading-7 ${valueColor}`}>
        {value}
      </div>
    </div>
  )
}

function SummarySection({ title, items, dotColor }) {
  if (!items || items.length === 0) return null
  return (
    <section>
      <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#44546F] mb-2">
        {title}
      </h3>
      <ul className="space-y-1.5">
        {items.map((item, idx) => (
          <li
            key={idx}
            className="flex items-start gap-2.5 text-[13px] leading-5 text-[#172B4D]"
          >
            <span
              className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
              style={{ backgroundColor: dotColor }}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
