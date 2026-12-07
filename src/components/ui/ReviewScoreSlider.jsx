import { reviewStatusLabel } from '../../constants/reviewStatus'

export default function ReviewScoreSlider({ value, onChange, disabled = false, compact = false }) {
  const n = Math.min(10, Math.max(1, Number(value || 5)))
  const pct = ((n - 1) / 9) * 100
  const color = n >= 8 ? '#059669' : n >= 5 ? '#d97706' : '#dc2626'
  return (
    <label className={`block ${compact ? 'min-w-44' : ''}`}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500">حالة المراجعة</span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ backgroundColor: color }}>{n} / 10 · {reviewStatusLabel(n)}</span>
      </div>
      <input
        type="range"
        min="1"
        max="10"
        step="1"
        value={n}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer disabled:cursor-not-allowed"
        style={{ accentColor: color, background: `linear-gradient(90deg, ${color} ${pct}%, #e2e8f0 ${pct}%)`, height: 6, borderRadius: 9999, appearance: 'auto' }}
        aria-label="حالة المراجعة"
      />
      <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>1</span><span>5</span><span>10</span></div>
    </label>
  )
}
