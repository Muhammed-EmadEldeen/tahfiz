export const REVIEW_STATUSES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']

export const DEFAULT_REVIEW_STATUS = '5'

export const REVIEW_STATUS_OPTIONS = REVIEW_STATUSES.map((value) => {
  const n = Number(value)
  let label = 'متوسط'
  if (n <= 3) label = 'ضعيف'
  else if (n <= 6) label = 'متوسط'
  else if (n <= 8) label = 'جيد'
  else label = 'ممتاز'
  return { value, label, title: `${value} / 10 — ${label}` }
})

export function reviewStatusLabel(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 'غير محدد'
  if (n <= 3) return 'ضعيف'
  if (n <= 6) return 'متوسط'
  if (n <= 8) return 'جيد'
  return 'ممتاز'
}

export function statusTone(value) {
  const n = Number(value)
  if (n >= 8) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (n >= 5) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-red-50 text-red-700 border-red-200'
}
