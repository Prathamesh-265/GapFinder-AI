import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loader from './Loader'

export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loader messages={['Checking your session']} className="min-h-screen justify-center" />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}
