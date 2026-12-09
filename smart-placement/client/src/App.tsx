import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { Shell } from './components/Shell'
import { ApplicationsPage } from './pages/Applications'
import { DashboardPage } from './pages/Dashboard'
import { DirectoryPage, StudentViewPage } from './pages/Directory'
import { JobDetailPage } from './pages/JobDetail'
import { JobsPage } from './pages/Jobs'
import { LoginPage } from './pages/Login'
import { ProfilePage } from './pages/Profile'
import { RegisterPage } from './pages/Register'

function Guard() {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-8">Loading session…</p>
  if (!user) return <Navigate to="/login" replace />
  return <Shell />
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<Guard />}>
        <Route index element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="directory" element={<DirectoryPage />} />
        <Route path="students/:id" element={<StudentViewPage />} />
      </Route>
    </Routes>
  )
}
