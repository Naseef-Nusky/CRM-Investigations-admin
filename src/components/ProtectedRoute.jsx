import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Loading…
      </div>
    )
  }

  const isPlatform = user?.role === 'PLATFORM_ADMIN' && user?.organization?.isPlatform
  if (!user || !isPlatform) {
    return <Navigate to="/login" replace />
  }

  return children
}
