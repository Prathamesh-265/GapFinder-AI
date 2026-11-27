import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ChatProvider } from './context/ChatContext'
import SmoothScroll from './components/SmoothScroll'
import ProtectedRoute from './components/ProtectedRoute'
import AppShell from './components/AppShell'
import Login from './pages/Login'
import Upload from './pages/Upload'
import Quiz from './pages/Quiz'
import GapReport from './pages/GapReport'
import RevisionPlan from './pages/RevisionPlan'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <SmoothScroll>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AppShell />}>
                  <Route path="/upload" element={<Upload />} />
                  <Route path="/quiz" element={<Quiz />} />
                  <Route path="/gap-report" element={<GapReport />} />
                  <Route path="/plan" element={<RevisionPlan />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/upload" replace />} />
            </Routes>
          </SmoothScroll>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
