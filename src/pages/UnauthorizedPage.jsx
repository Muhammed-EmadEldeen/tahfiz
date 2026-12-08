import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function UnauthorizedPage() {
  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><ShieldAlert size={28}/></div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">ليس لديك صلاحية للوصول</h1>
        <p className="mt-2 text-sm leading-7 text-slate-500">هذه الصفحة متاحة لحسابات المشرف فقط.</p>
        <Link to="/" className="mt-6 inline-block rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white">العودة إلى لوحة التحكم</Link>
      </div>
    </main>
  )
}
