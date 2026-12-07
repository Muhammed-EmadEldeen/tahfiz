import { NavLink } from 'react-router-dom'
import { BarChart3, BookOpenCheck, CalendarCheck, LayoutDashboard, ShieldCheck, UserCircle, Users } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'

const links = [
  { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
  { to: '/record', label: 'تسجيل الحفظ', icon: BookOpenCheck },
  { to: '/review', label: 'المراجعة', icon: CalendarCheck },
  { to: '/profile', label: 'الملف الشخصي', icon: UserCircle },
  { to: '/admin', label: 'لوحة الإدارة', icon: ShieldCheck },
  { to: '/users', label: 'إدارة المستخدمين', icon: Users },
]

export default function Sidebar() {
  const { isAdmin } = useAuth()

  const visibleLinks = links.filter((link) => !['/record', '/admin', '/users'].includes(link.to) || isAdmin)

  return (
    <aside className="fixed inset-y-0 right-0 z-40 hidden w-64 border-l border-slate-200 bg-white lg:flex lg:flex-col">
      <div className="flex h-20 items-center gap-3 px-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
          <BarChart3 size={23} />
        </div>
        <div>
          <p className="font-bold text-slate-900">دار التحفيظ</p>
          <p className="text-xs text-slate-400">منصة المتابعة والحفظ</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-4 pt-4">
        {visibleLinks.map(({ to, label, icon: Icon }) => {
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="m-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
        <p className="text-xs font-medium text-emerald-800">تقدمك هذا الأسبوع</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
          <div className="h-full w-[72%] rounded-full bg-emerald-600" />
        </div>
        <p className="mt-2 text-xs text-emerald-700">٧٢٪ من الهدف الأسبوعي</p>
      </div>
    </aside>
  )
}
