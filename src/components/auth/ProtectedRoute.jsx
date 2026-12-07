import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

export default function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoadingScreen />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function AdminRoute() {
  const { session, profile, loading, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoadingScreen />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  if (!profile || !isAdmin) return <Navigate to="/unauthorized" replace />
  return <Outlet />
}

export function GuestRoute() {
  const { session, loading } = useAuth()

  if (loading) return <AuthLoadingScreen />
  if (session) return <Navigate to="/" replace />
  return <Outlet />
}

function AuthLoadingScreen() {
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <span className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700" />
        <span className="text-sm">جارٍ التحقق من الجلسة...</span>
      </div>
    </div>
  )
}
