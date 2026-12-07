export default function Card({ children, className = '' }) {
  return <div className={`rounded-2xl border border-slate-200/80 bg-white ${className}`}>{children}</div>
}
