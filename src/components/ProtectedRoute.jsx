import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loading } from './ui'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading label="Loading…" size="lg" center className="min-h-0" />
      </div>
    )
  }

  const isPlatform = user?.role === 'PLATFORM_ADMIN' && user?.organization?.isPlatform
  if (!user || !isPlatform) {
    return <Navigate to="/login" replace />
  }

  return children
}
