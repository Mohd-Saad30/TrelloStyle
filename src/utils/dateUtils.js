const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function parseLocalDate(dateStr) {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

export function formatDueDate(dateStr) {
  const date = parseLocalDate(dateStr)
  if (!date) return ''
  const now = new Date()
  const month = MONTHS_SHORT[date.getMonth()]
  const day = date.getDate()
  if (date.getFullYear() !== now.getFullYear()) {
    return `${month} ${day}, ${date.getFullYear()}`
  }
  return `${month} ${day}`
}

export function getDueState(dateStr, completed) {
  if (!dateStr) return 'none'
  if (completed) return 'complete'
  const due = parseLocalDate(dateStr)
  if (!due) return 'none'

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000)

  if (diffDays < 0) return 'overdue'
  if (diffDays <= 1) return 'dueSoon'
  return 'upcoming'
}

export function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatTimestamp(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const month = MONTHS_SHORT[d.getMonth()]
  const day = d.getDate()
  let hours = d.getHours()
  const mins = String(d.getMinutes()).padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${month} ${day} at ${hours}:${mins} ${ampm}`
}

export function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1)
  const startOffset = firstDay.getDay()
  const gridStart = new Date(year, month, 1 - startOffset)

  const days = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    days.push({
      date: d,
      iso: toISODate(d),
      inCurrentMonth: d.getMonth() === month,
      dayName: DAYS_SHORT[d.getDay()],
      dayNumber: d.getDate(),
    })
  }
  return days
}

export function getWeekDays(anchorDate) {
  const start = new Date(anchorDate)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - start.getDay())
  const days = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push({
      date: d,
      iso: toISODate(d),
      inCurrentMonth: d.getMonth() === anchorDate.getMonth(),
      dayName: DAYS_SHORT[d.getDay()],
      dayNumber: d.getDate(),
    })
  }
  return days
}

export function formatMonthYear(date) {
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`
}
