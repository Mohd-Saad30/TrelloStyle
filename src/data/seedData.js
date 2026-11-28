// ─── Static constants used throughout the app ────────────────────────────────
// No seed / demo data lives here — users start with a blank workspace.

export const BOARD_THEMES = [
  {
    id: 'cobalt',
    name: 'Cobalt',
    bg: '#0C66E4',
    gradient: 'linear-gradient(135deg,#0C66E4 0%,#1D4ED8 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    bg: '#0EA5E9',
    gradient: 'linear-gradient(135deg,#0EA5E9 0%,#0369A1 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'forest',
    name: 'Forest',
    bg: '#16A34A',
    gradient: 'linear-gradient(135deg,#16A34A 0%,#14532D 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    bg: '#EA580C',
    gradient: 'linear-gradient(135deg,#EA580C 0%,#9A3412 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'slate',
    name: 'Slate',
    bg: '#475569',
    gradient: 'linear-gradient(135deg,#475569 0%,#1E293B 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'plum',
    name: 'Plum',
    bg: '#7C3AED',
    gradient: 'linear-gradient(135deg,#7C3AED 0%,#4C1D95 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
  {
    id: 'sand',
    name: 'Sand',
    bg: '#D97706',
    gradient: 'linear-gradient(135deg,#D97706 0%,#92400E 100%)',
    headerBg: 'rgba(0,0,0,0.18)',
    text: '#ffffff',
  },
]

export const LABEL_PALETTE = [
  { id: 'green',  defaultName: 'Green',  bg: '#4BCE97', text: '#164B35' },
  { id: 'yellow', defaultName: 'Yellow', bg: '#F5CD47', text: '#533F04' },
  { id: 'orange', defaultName: 'Orange', bg: '#FEA362', text: '#702E00' },
  { id: 'red',    defaultName: 'Red',    bg: '#F87168', text: '#5D1F1A' },
  { id: 'purple', defaultName: 'Purple', bg: '#9F8FEF', text: '#352C63' },
  { id: 'blue',   defaultName: 'Blue',   bg: '#579DFF', text: '#09326C' },
]

export const COVER_COLORS = [
  { id: 'none',   name: 'None',   hex: '',      bg: null },
  { id: 'blue',   name: 'Blue',   hex: '#0C66E4', bg: '#0C66E4' },
  { id: 'green',  name: 'Green',  hex: '#16A34A', bg: '#16A34A' },
  { id: 'yellow', name: 'Yellow', hex: '#CA8A04', bg: '#CA8A04' },
  { id: 'orange', name: 'Orange', hex: '#EA580C', bg: '#EA580C' },
  { id: 'red',    name: 'Red',    hex: '#DC2626', bg: '#DC2626' },
  { id: 'purple', name: 'Purple', hex: '#7C3AED', bg: '#7C3AED' },
  { id: 'teal',   name: 'Teal',   hex: '#0D9488', bg: '#0D9488' },
]

export const CARD_STATUSES = [
  { id: 'none',        label: 'No Status',   color: '#6B7280' },
  { id: 'todo',        label: 'To Do',       color: '#6B7280' },
  { id: 'in_progress', label: 'In Progress', color: '#0C66E4' },
  { id: 'in_review',   label: 'In Review',   color: '#D97706' },
  { id: 'blocked',     label: 'Blocked',     color: '#DC2626' },
  { id: 'done',        label: 'Done',        color: '#16A34A' },
]

export const CARD_PRIORITIES = [
  { id: 'none',   label: 'No Priority', icon: '–',  color: '#6B7280' },
  { id: 'low',    label: 'Low',         icon: '↓',  color: '#16A34A' },
  { id: 'medium', label: 'Medium',      icon: '→',  color: '#D97706' },
  { id: 'high',   label: 'High',        icon: '↑',  color: '#DC2626' },
]

/** Returns a theme object by id; falls back to cobalt if not found. */
export function getThemeById(themeId) {
  return BOARD_THEMES.find((t) => t.id === themeId) ?? BOARD_THEMES[0]
}
