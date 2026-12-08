import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Search, UserCircle } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'

export default function Header() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const fullName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'مستخدم'
  const initials = fullName.includes(' ') ? fullName.split(' ').slice(0, 2).map(part => part[0]).join(' ') : fullName.slice(0, 2)
  const roleLabel = isAdmin ? 'مشرف' : 'طالب'

  const handleLogout = async () => {
    setLoggingOut(true)
    await signOut()
    setLoggingOut(false)
    setMenuOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="relative hidden w-full max-w-sm md:block">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="search"
          aria-label="بحث"
          placeholder="ابحث في السور والآيات"
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
        />
      </div>

      <div className="relative flex items-center gap-2 sm:gap-3">
        <button className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500" aria-label="الإشعارات">
          <Bell size={19} />
          <span className="absolute left-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-amber-500" />
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex items-center gap-3 rounded-xl p-1.5 text-right hover:bg-slate-50"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">{initials}</div>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">{fullName}</p>
            <p className="text-xs text-slate-400">{roleLabel}</p>
          </div>
          <ChevronDown className="hidden text-slate-400 sm:block" size={16} />
        </button>
        {menuOpen && (
          <div className="absolute left-0 top-full z-20 mt-2 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-md">
            <Link
              to="/profile"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <UserCircle className="h-4 w-4" />
              الملف الشخصي
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
              disabled={loggingOut}
            >
              {loggingOut ? (
                <>
                  <svg className="h-4 w-4 animate-spin text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4.93 4.93a10 10 0 0114.14 0M1 12h2m18 0h2m-4.93 7.07a10 10 0 000-14.14M23 12h-2" />
                  </svg>
                  تسجيل الخروج...
                </>
              ) : (
                <>
                  <LogOut className="h-4 w-4" />
                  تسجيل الخروج
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
