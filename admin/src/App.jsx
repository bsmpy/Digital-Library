import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import BooksPage from './pages/BooksPage'
import GenresPage from './pages/GenresPage'
import StaffUsersPage from './pages/StaffUsersPage'
import PagesPage from './pages/PagesPage'
import ActivityLogsPage from './pages/ActivityLogsPage'
import ProtectedRoute from './components/ProtectedRoute'
import { useAdminAuth } from './context/AdminAuthContext'
import { getAdminHomePath } from './api'
import { useAdminLang } from './i18n.jsx'

function RoleHomeRedirect() {
  const { user, loading } = useAdminAuth()
  const { t } = useAdminLang()

  if (loading) return <div className="center-screen">{t('loading')}</div>
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={getAdminHomePath(user.role)} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RoleHomeRedirect />} />
      <Route path="/dashboard" element={<ProtectedRoute roles={['ADMIN', 'SUPER_ADMIN', 'DEVELOPER']}><DashboardPage /></ProtectedRoute>} />
      <Route path="/books" element={<ProtectedRoute roles={['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER']}><BooksPage /></ProtectedRoute>} />
      <Route path="/genres" element={<ProtectedRoute roles={['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER']}><GenresPage /></ProtectedRoute>} />
      <Route path="/pages/:pageKey" element={<ProtectedRoute roles={['ADMIN', 'SUPER_ADMIN', 'DEVELOPER']}><PagesPage /></ProtectedRoute>} />
      <Route path="/pages" element={<Navigate to="/pages/contact" replace />} />
      <Route path="/staff-users" element={<ProtectedRoute roles={['SUPER_ADMIN', 'DEVELOPER']}><StaffUsersPage /></ProtectedRoute>} />
      <Route path="/activity-logs" element={<ProtectedRoute roles={['DEVELOPER']}><ActivityLogsPage /></ProtectedRoute>} />
      <Route path="*" element={<RoleHomeRedirect />} />
    </Routes>
  )
}
