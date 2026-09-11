import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext'
import { useAdminLang } from '../i18n.jsx'
import { getAdminHomePath } from '../api'

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading } = useAdminAuth()
  const { t } = useAdminLang()
  const location = useLocation()

  if (loading) return <div className="center-screen">{t('loading')}</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // Send the user to the landing page their own role can actually open,
  // instead of always to /books (which a future role might not have).
  if (roles.length && !roles.includes(user.role)) {
    return <Navigate to={getAdminHomePath(user.role)} replace />
  }

  return children
}
