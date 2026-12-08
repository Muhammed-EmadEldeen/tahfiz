import { NavLink } from 'react-router-dom'
import { BookOpenCheck, CalendarCheck, LayoutDashboard, ShieldCheck, UserCircle, UserPlus } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'

const links = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard },
  { to: '/record', label: 'تسجيل', icon: BookOpenCheck, adminOnly: true },
  { to: '/review', label: 'مراجعة', icon: CalendarCheck },
  { to: '/admin', label: 'المستخدمون', icon: ShieldCheck, adminOnly: true },
  { to: '/users', label: 'إضافة', icon: UserPlus, adminOnly: true },
  { to: '/profile', label: 'حسابي', icon: UserCircle },
]

export default function MobileNav() {
  const { isAdmin } = useAuth()
  const visibleLinks = links.filter((link) => !link.adminOnly || isAdmin)

  return (
    <nav className={`fixed inset-x-0 bottom-0 z-50 grid border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] lg:hidden ${visibleLinks.length === 6 ? 'grid-cols-6' : visibleLinks.length === 5 ? 'grid-cols-5' : visibleLinks.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {visibleLinks.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-emerald-700' : 'text-slate-400'}`}
        >
          <Icon size={20} strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
