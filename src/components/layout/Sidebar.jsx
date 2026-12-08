import { NavLink } from 'react-router-dom'
import { BarChart3, BookOpenCheck, CalendarCheck, LayoutDashboard, ShieldCheck, UserCircle, UserPlus } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'

const links = [
  { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
  { to: '/record', label: 'تسجيل الحفظ', icon: BookOpenCheck, adminOnly: true },
  { to: '/review', label: 'المراجعة', icon: CalendarCheck },
  { to: '/admin', label: 'لوحة إدارة المستخدمين', icon: ShieldCheck, adminOnly: true },
  { to: '/users', label: 'إضافة المستخدمين', icon: UserPlus, adminOnly: true },
]

export default function Sidebar() {
  const { isAdmin, profile, user } = useAuth()
  const visibleLinks = links.filter((link) => !link.adminOnly || isAdmin)
  const name = profile?.full_name || user?.email?.split('@')[0] || 'مستخدم'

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
        {visibleLinks.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
          >
            <Icon size={19} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <NavLink
          to="/profile"
          className={({ isActive }) => `flex items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <UserCircle size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="text-[11px] text-slate-400">الملف الشخصي</p>
            </div>
          </div>
        </NavLink>
      </div>
    </aside>
  )
}
