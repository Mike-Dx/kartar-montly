import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/AuthProvider'
import { Skeleton } from '@/components/ui/skeleton'

function FullPageLoading() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}

export function RequireAuth() {
  const { session, member, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageLoading />
  if (!session || !member) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const { isAdmin, loading } = useAuth()
  if (loading) return <FullPageLoading />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}

export function RedirectIfAuth() {
  const { session, member, loading } = useAuth()
  if (loading) return <FullPageLoading />
  if (session && member) return <Navigate to="/" replace />
  return <Outlet />
}

